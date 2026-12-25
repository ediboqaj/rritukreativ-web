"""The cars the app can talk to.

DemoCar       a simulated car
OverdriveCar  a real car, through the OverDrive app on its own screen (works for Chinese imports)
RealCar       a real car, through BYD's overseas cloud (only cars sold outside China)

Each offers start(), close(), status(refresh) and command(name, args).
"""

import asyncio
import ipaddress
import logging
import os
import time
from urllib.parse import urlsplit

import aiohttp

log = logging.getLogger("car")

COMMANDS = {
    "lock", "unlock", "climate_on", "climate_off", "find", "flash",
    "windows_open", "windows_close", "trunk_open", "trunk_close", "charge_start",
}
# These give someone access to the car, so the server asks for the app PIN.
NEEDS_PIN = {"unlock", "windows_open", "trunk_open"}
# The minutes BYD accepts, and the code it uses for each.
CLIMATE_MINUTES = {10: 1, 15: 2, 20: 3, 25: 4, 30: 5}


class CarError(Exception):
    """A problem whose message is safe and useful to show in the app."""


def climate_args(args):
    """Return a valid (temperature, minutes) pair or raise CarError."""
    temp, minutes = args.get("temperature", 21), args.get("minutes", 15)
    if type(temp) not in (int, float) or not 17 <= temp <= 31:
        raise CarError("Choose a temperature from 17 to 31 °C.")
    if type(minutes) is not int or minutes not in CLIMATE_MINUTES:
        raise CarError("Choose 10, 15, 20, 25 or 30 minutes.")
    return temp, minutes


def patch_for(name, args):
    """What a successful command changes in the status."""
    if name == "climate_on":
        return {"climate_on": True, "target_temp": args.get("temperature", 21)}
    return {
        "lock": {"locked": True},
        "unlock": {"locked": False},
        "climate_off": {"climate_on": False},
        "windows_open": {"windows_open": True},
        "windows_close": {"windows_open": False},
        "trunk_open": {"trunk_open": True},
        "trunk_close": {"trunk_open": False},
        "charge_start": {"charging": True},
    }.get(name, {})


class DemoCar:
    """A pretend Sealion 7. Nothing here contacts BYD."""

    delay = 1.2

    def __init__(self):
        self.state = {
            "demo": True, "controls": True, "can_start_charging": True, "name": "Sealion 7", "battery": 72,
            "range_km": 338, "odometer_km": 12480, "locked": True,
            "climate_on": False, "target_temp": 21, "inside_temp": 14, "outside_temp": 6,
            "plugged_in": True, "charging": False, "charge_kw": None, "minutes_to_full": None,
            "windows_open": False, "trunk_open": False, "doors_open": False,
            "tyres": [2.5, 2.5, 2.6, 2.6], "tyre_unit": "bar",
            "latitude": 52.3702, "longitude": 4.8952, "warnings": [],
        }

    async def start(self):
        pass

    async def close(self):
        pass

    async def status(self, refresh=False):
        return {**self.state, "updated_at": int(time.time())}

    async def command(self, name, args):
        if name == "climate_on":
            climate_args(args)
        if name == "charge_start" and self.state["charging"]:
            raise CarError("The car is already charging.")
        await asyncio.sleep(self.delay)
        self.state.update(patch_for(name, args))
        if name == "charge_start":
            self.state.update(charge_kw=11.0, minutes_to_full=135)


class LiveCar:
    """Shared by the real cars: remembers the last status and limits how often the car is asked."""

    max_age = 60  # seconds before a normal status call asks the car again
    min_gap = 15  # seconds between forced refreshes

    def __init__(self):
        self.cache = None
        self.asked_at = float("-inf")
        self.lock = asyncio.Lock()

    async def status(self, refresh=False):
        async with self.lock:
            age = time.monotonic() - self.asked_at
            if self.cache is None or age > (self.min_gap if refresh else self.max_age):
                fresh = await self._fetch()  # None if the car didn't answer
                if fresh:
                    self.cache = fresh
                elif self.cache is None:
                    raise CarError(self.silent)
                else:
                    # Keep the old numbers and their old time, so the app shows their real age.
                    self.cache["warnings"] = ["The car didn't answer the last update."]
                self.asked_at = time.monotonic()
            return dict(self.cache)

    def unsure(self):
        """Ask the car again next time, and say that the result of a command is unknown."""
        self.asked_at = float("-inf")
        return CarError("The car didn't confirm this. It may still have happened, so check the car.")


class RealCar(LiveCar):
    """A BYD reached through BYD's overseas cloud with the unofficial pyBYD library."""

    silent = "The car didn't answer. It may be asleep or out of coverage. Try again in a minute."

    def __init__(self, client=None):
        super().__init__()
        self.client = client
        self.vin = None
        self.name = "My BYD"
        self.controls = False
        self.temp_offset = None

    async def start(self):
        from pybyd import BydClient, BydConfig

        if self.client is None:
            # pyBYD would take an empty setting literally instead of using its default.
            for key in [k for k, v in os.environ.items() if k.startswith("BYD_") and not v]:
                del os.environ[key]
            self.client = BydClient(BydConfig.from_env())
        await self.client.async_start()
        await self.client.login()
        cars = await self.client.get_vehicles()
        wanted = os.environ.get("BYD_VIN")
        found = [c for c in cars if not wanted or c.vin == wanted]
        if len(found) != 1:
            raise CarError(f"Found {len(found)} matching cars on this BYD account. Check sharing, or set BYD_VIN.")
        self.vin = found[0].vin
        self.name = found[0].auto_alias or found[0].model_name or self.name
        if os.environ.get("BYD_CONTROL_PIN"):
            # Tried once per start on purpose: BYD locks the PIN after repeated failures.
            from pybyd.exceptions import BydError
            try:
                await self.client.verify_command_access(self.vin)
                self.controls = True
            except BydError as error:
                log.error("Controls are off, BYD did not accept the control PIN: %s", type(error).__name__)

    async def close(self):
        if self.client:
            await self.client.async_close()

    async def _try(self, what, call):
        """Return the result of a call, or None if BYD can't answer it now."""
        from pybyd.exceptions import BydError
        try:
            return await call
        except BydError as error:
            log.warning("%s unavailable: %s", what, type(error).__name__)
            return None

    async def _fetch(self):
        live = await self._try("Live data", self.client.get_vehicle_realtime(self.vin))
        if live is None:
            return None
        air = await self._try("Climate", self.client.get_hvac_status(self.vin))
        plug = await self._try("Charging", self.client.get_charging_status(self.vin))
        gps = await self._try("Location", self.client.get_gps_info(self.vin))
        if air:
            self.temp_offset = air.temp_offset
        return {**to_status(live, air, plug, gps), "name": self.name, "controls": self.controls}

    async def command(self, name, args):
        from pybyd import exceptions as errors

        if not self.controls:
            raise CarError("Controls are off. Check BYD_CONTROL_PIN on the server, then restart it.")
        async with self.lock:
            try:
                result = await self._send(name, args)
            except errors.BydEndpointNotSupportedError:
                raise CarError("Your car or this BYD account doesn't allow that.") from None
            except errors.BydControlPasswordError:
                self.controls = False
                raise CarError("BYD rejected the control PIN, so controls are now off.") from None
            except (errors.BydRateLimitError, errors.BydServiceBusyError):
                raise CarError("BYD is busy or still handling another command. Wait a minute.") from None
            except errors.BydError as error:
                log.warning("%s failed: %s", name, type(error).__name__)
                raise self.unsure() from None
            if getattr(result, "success", True) is False:
                raise self.unsure()
            if self.cache:
                self.cache.update(patch_for(name, args))

    async def _send(self, name, args):
        if name == "climate_on":
            from pybyd.models.control import ClimateStartParams
            temp, minutes = climate_args(args)
            extra = {} if self.temp_offset is None else {"temp_offset": self.temp_offset}
            params = ClimateStartParams(temperature=temp, time_span=CLIMATE_MINUTES[minutes], **extra)
            return await self.client.start_climate(self.vin, params=params)
        method = {
            "lock": "lock", "unlock": "unlock", "climate_off": "stop_climate",
            "find": "find_car", "flash": "flash_lights",
            "windows_open": "open_windows", "windows_close": "close_windows",
            "trunk_open": "open_trunk", "trunk_close": "close_trunk",
            "charge_start": "start_charging",
        }[name]
        return await getattr(self.client, method)(self.vin)


def any_open(values, open_value, unknown):
    known = [v for v in values if v is not None and v != unknown]
    return any(v == open_value for v in known) if known else None


def to_status(live, air, plug, gps):
    """Turn pyBYD's models into the plain status the app shows. None means unknown."""
    from pybyd.models.realtime import ChargingState, DoorOpenState, LockState, TirePressureUnit, WindowState

    sides = ("left_front", "right_front", "left_rear", "right_rear")
    locks = [getattr(live, f"{s}_door_lock") for s in sides]
    locks = [v for v in locks if v in (LockState.LOCKED, LockState.UNLOCKED)]
    percents = [p for p in (getattr(live, f"{s}_window_pct") for s in sides) if p is not None]
    windows = any_open([getattr(live, f"{s}_window") for s in sides], WindowState.OPEN, WindowState.UNKNOWN)
    if percents:
        windows = bool(windows) or any(p > 0 for p in percents)
    charging = live.effective_charging_state
    active = charging == ChargingState.CHARGING if charging != ChargingState.UNKNOWN else None
    if active is None and plug:
        active = plug.is_charging
    # Live data reads the same unplugged as plugged in but idle, so only the charging call can tell.
    plugged = None
    if active or live.is_charger_connected:
        plugged = True
    elif plug and plug.connect_state is not None and plug.connect_state >= 0:
        plugged = plug.is_connected
    warnings = []
    if live.rapid_tire_leak:
        warnings.append("Fast tyre pressure loss reported.")
    elif live.tirepressure_system:
        warnings.append("Tyre pressure warning reported.")
    return {
        "demo": False,
        "can_start_charging": True,
        "battery": live.elec_percent,
        "range_km": live.endurance_mileage,
        "odometer_km": live.total_mileage,
        "locked": all(v == LockState.LOCKED for v in locks) if locks else None,
        "climate_on": air.is_ac_on if air else None,
        "target_temp": (air.main_setting_temp_new or air.main_setting_temp) if air else None,
        "inside_temp": air.temp_in_car if air and air.interior_temp_available else live.temp_in_car,
        "outside_temp": air.temp_out_car if air else None,
        "plugged_in": plugged,
        "charging": active,
        "charge_kw": live.charge_power if (live.charge_power_unit or "kW").lower() == "kw" else None,
        "minutes_to_full": live.time_to_full_minutes if active else None,
        "windows_open": windows,
        "trunk_open": any_open([live.trunk_lid], DoorOpenState.OPEN, DoorOpenState.UNKNOWN),
        "doors_open": any_open([getattr(live, f"{s}_door") for s in sides], DoorOpenState.OPEN, DoorOpenState.UNKNOWN),
        "tyres": [getattr(live, f"{s}_tire_pressure") for s in sides],
        "tyre_unit": {TirePressureUnit.BAR: "bar", TirePressureUnit.PSI: "psi", TirePressureUnit.KPA: "kPa"}.get(
            live.tire_press_unit, ""),
        "latitude": gps.latitude if gps else None,
        "longitude": gps.longitude if gps else None,
        "warnings": warnings,
        "updated_at": int(time.time()),
    }


def check_url(url):
    """Return the address if the access code can be sent to it safely."""
    parts = urlsplit(url)
    host = parts.hostname or ""
    try:
        private = not ipaddress.ip_address(host).is_global  # includes Tailscale's 100.64.0.0/10
    except ValueError:
        private = host == "localhost" or host.endswith((".ts.net", ".local"))
    if parts.scheme == "https" and host or parts.scheme == "http" and private:
        return url.rstrip("/")
    raise CarError("Set OVERDRIVE_URL to the car's Tailscale address (http://100.x.y.z:8080) or an https address.")


class OverdriveCar(LiveCar):
    """A car reached through the OverDrive app running on its own screen. BYD's cloud is not needed."""

    max_age, min_gap = 15, 3  # the car's own screen answers, so asking is cheap
    silent = "Can't reach the car. Its screen may be asleep or offline."
    paths = {
        "lock": ("lock", {}),
        "unlock": ("unlock", {}),
        "climate_off": ("climate", {"action": "power_off"}),
        "find": ("find-car", {}),
        "flash": ("flash", {}),
        "windows_open": ("window", {"action": "vent"}),
        "windows_close": ("window", {"area": 0, "command": 2}),
        "trunk_open": ("trunk", {"action": "open"}),
        "trunk_close": ("trunk", {"action": "close"}),
    }

    def __init__(self, url, code, name="My BYD"):
        super().__init__()
        self.url, self.code, self.name = check_url(url), code, name
        self.http = self.token = None
        self.sign_in_after = float("-inf")

    async def start(self):
        if not self.code:
            raise CarError("Set OVERDRIVE_CODE to the access code shown in OverDrive.")
        # The car is often asleep, so don't insist on reaching it now.
        self.http = aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=20, connect=8))

    async def close(self):
        if self.http:
            await self.http.close()

    async def _request(self, method, path, body=None, wait=20):
        """Return (HTTP status, JSON object). Network trouble raises OSError or TimeoutError."""
        headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}
        try:
            async with self.http.request(method, self.url + path, json=body, headers=headers, allow_redirects=False,
                                         timeout=aiohttp.ClientTimeout(total=wait, connect=8)) as reply:
                data = await reply.json(content_type=None)
                return reply.status, data if isinstance(data, dict) else {}
        except (aiohttp.ClientError, ValueError) as error:
            raise OSError(type(error).__name__) from None

    async def _call(self, method, path, body=None, wait=20):
        if not self.token:
            await self._sign_in()
        status, data = await self._request(method, path, body, wait)
        if status == 401:  # refused before anything ran, so it is safe to send again
            await self._sign_in()
            status, data = await self._request(method, path, body, wait)
        return status, data

    async def _sign_in(self):
        self.token = None
        if time.monotonic() >= self.sign_in_after:
            _, data = await self._request("POST", "/auth/token", {"token": self.code})
        else:
            data = {}
        if not data.get("jwt"):
            # OverDrive reports every failed try on the car and blocks repeats, so wait before the next one.
            if data:
                self.sign_in_after = time.monotonic() + 600
            raise CarError("OverDrive refused the sign-in. Check OVERDRIVE_CODE on the server, or wait 10 minutes.")
        self.token = data["jwt"]

    async def _fetch(self):
        try:
            _, state = await self._call("GET", "/api/vehicle/state")
            _, more = await self._call("GET", "/status")
            _, gps = await self._call("GET", "/api/gps")
        except (OSError, TimeoutError) as error:
            log.warning("Car unreachable: %s", type(error).__name__)
            return None
        if not state.get("success"):
            return None
        return {**overdrive_status(state, more, gps), "name": self.name}

    async def command(self, name, args):
        if name == "charge_start":
            raise CarError("Starting a charge needs BYD's cloud, which this car doesn't use here.")
        path, body = self.paths.get(name, ("climate", {}))
        if name == "climate_on":
            temp, minutes = climate_args(args)
            body = {"action": "power_on", "temp": temp, "remoteDurationMinutes": minutes, "autoOffMinutes": minutes}
        async with self.lock:
            try:
                if not self.token:
                    await self._sign_in()
            except (OSError, TimeoutError):
                raise CarError(self.silent + " Nothing was sent.") from None
            try:
                # Locking can take a while: OverDrive waits until the car reports the new state.
                status, data = await self._call("POST", "/api/vehicle/" + path, body, wait=60)
            except (OSError, TimeoutError):
                raise self.unsure() from None
            if status == 428:
                raise CarError("Turn off OverDrive's Face ID or fingerprint lock to use this here. The app PIN protects it.")
            outcome = data.get("outcome")
            if outcome == "blocked_driving":
                raise CarError("Not while the car is being driven.")
            if outcome == "not_supported":
                raise CarError("OverDrive can't do that on this car.")
            if data.get("success") is not True:
                log.warning("%s failed: HTTP %s, %s", name, status, outcome)
                raise self.unsure()
            if self.cache:
                self.cache.update(patch_for(name, args))


def overdrive_status(state, more, gps):
    """Turn OverDrive's replies into the plain status the app shows. None means unknown."""
    def part(source, key):
        value = source.get(key)
        return value if isinstance(value, dict) else {}

    def any_true(values, keys):
        known = [values[k] for k in keys if isinstance(values.get(k), bool)]
        return any(known) if known else None

    sides = ("lf", "rf", "lr", "rr")
    doors, battery, air = part(state, "doors"), part(state, "battery"), part(state, "climate")
    charge = part(more, "charging")
    if not more.get("vehicleDataReady") or charge.get("status") == "UNKNOWN":
        charge = {}
    place = part(gps, "location")
    # OverDrive's numbers are the reverse of BYD's: here 1 is locked and 2 is unlocked.
    locked = {1: True, 2: False}.get(doors.get("overall"))
    tyres = [part(part(state, "tyres"), k).get("kPa") for k in ("fl", "fr", "rl", "rr")]
    warnings = []
    if locked and doors.get("scope") == "driver_door":
        warnings.append("Only the driver's door is confirmed locked.")
    active = charge.get("charging")
    stamp = state.get("timestamp")
    return {
        "demo": False,
        "controls": True,
        "can_start_charging": False,
        "battery": battery.get("soc"),
        "range_km": battery.get("rangeKm"),
        "odometer_km": part(state, "odometer").get("totalKm"),
        "locked": locked,
        "climate_on": True if air.get("remoteClimateActive") else air.get("acOn"),
        "target_temp": air.get("setpointDriver"),
        "inside_temp": air.get("insideTempC"),
        "outside_temp": None,
        "plugged_in": charge.get("plugged"),
        "charging": active,
        "charge_kw": charge.get("chargingPowerKW") if active else None,
        "minutes_to_full": charge.get("timeToFullMin") if active else None,
        "windows_open": any_true(part(state, "windowOpen"), sides),
        "trunk_open": any_true(part(state, "doorOpen"), ("trunk",)),
        "doors_open": any_true(part(state, "doorOpen"), sides),
        "tyres": [None if k is None else round(k / 100, 1) for k in tyres],
        "tyre_unit": "bar",
        "latitude": place.get("lat") if place.get("hasLocation") else None,
        "longitude": place.get("lng") if place.get("hasLocation") else None,
        "warnings": warnings,
        "updated_at": int(stamp / 1000) if stamp else int(time.time()),
    }
