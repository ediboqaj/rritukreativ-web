"""The two cars the app can talk to: a simulated one and a real BYD.

Both offer start(), close(), status(refresh) and command(name, args).
"""

import asyncio
import logging
import os
import time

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
            "demo": True, "controls": True, "name": "Sealion 7", "battery": 72,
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


class RealCar:
    """A BYD reached through the unofficial pyBYD library."""

    max_age = 60  # seconds before a normal status call asks the car again
    min_gap = 15  # seconds between forced refreshes, so BYD doesn't rate-limit us

    def __init__(self, client=None):
        self.client = client
        self.vin = None
        self.name = "My BYD"
        self.controls = False
        self.cache = None
        self.asked_at = float("-inf")
        self.temp_offset = None
        self.lock = asyncio.Lock()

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

    async def status(self, refresh=False):
        async with self.lock:
            age = time.monotonic() - self.asked_at
            if self.cache is None or age > (self.min_gap if refresh else self.max_age):
                await self._fetch()
            return dict(self.cache)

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
            if self.cache is None:
                raise CarError("The car didn't answer. It may be asleep or out of coverage. Try again in a minute.")
            # Keep the old numbers and their old time, so the app shows their real age.
            self.asked_at = time.monotonic()
            self.cache["warnings"] = ["The car didn't answer the last update."]
            return
        air = await self._try("Climate", self.client.get_hvac_status(self.vin))
        plug = await self._try("Charging", self.client.get_charging_status(self.vin))
        gps = await self._try("Location", self.client.get_gps_info(self.vin))
        if air:
            self.temp_offset = air.temp_offset
        self.cache = {**to_status(live, air, plug, gps), "name": self.name, "controls": self.controls}
        self.asked_at = time.monotonic()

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
                self.asked_at = float("-inf")
                raise CarError("The car didn't confirm this. It may still have happened, so check the car.") from None
            if getattr(result, "success", True) is False:
                self.asked_at = float("-inf")
                raise CarError("The car didn't confirm this. It may still have happened, so check the car.")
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
