"""Run with: python -m unittest discover tests"""

import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer

sys.path.insert(0, str(Path(__file__).parent.parent))

from pybyd import exceptions as errors
from pybyd.models.charging import ChargingStatus
from pybyd.models.gps import GpsInfo
from pybyd.models.hvac import HvacStatus
from pybyd.models.realtime import VehicleRealtimeData

from cars import COMMANDS, CarError, DemoCar, OverdriveCar, RealCar, check_url
from server import make_app

PASSWORD, PIN = "correct horse battery", "4821"


class ServerTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.car = DemoCar()
        self.car.delay = 0
        self.http = TestClient(TestServer(make_app(self.car, PASSWORD, PIN, https=False)))
        await self.http.start_server()
        self.addAsyncCleanup(self.http.close)

    async def sign_in(self):
        return await self.http.post("/api/login", json={"password": PASSWORD})

    async def test_nothing_works_without_signing_in(self):
        self.assertEqual((await self.http.get("/api/status")).status, 401)
        self.assertEqual((await self.http.post("/api/command/unlock", json={"pin": PIN})).status, 401)
        self.assertTrue(self.car.state["locked"])
        self.assertEqual((await self.http.get("/")).status, 200)

    async def test_source_and_settings_are_not_served(self):
        for path in ("/server.py", "/../server.py", "/%2e%2e/server.py", "/.env", "/../.env.example"):
            self.assertIn((await self.http.get(path)).status, (403, 404), path)

    async def test_cookie_is_protected_and_sign_out_ends_it(self):
        cookie = (await self.sign_in()).headers["Set-Cookie"]
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=Strict", cookie)
        self.assertEqual((await self.http.get("/api/status")).status, 200)
        token = cookie.split(";")[0]
        await self.http.post("/api/logout", json={})
        self.assertEqual((await self.http.get("/api/status", headers={"Cookie": token})).status, 401)

    async def test_password_guessing_is_stopped(self):
        for _ in range(5):
            self.assertEqual((await self.http.post("/api/login", json={"password": "no"})).status, 403)
        self.assertEqual((await self.sign_in()).status, 403)

    async def test_pin_is_required_and_guessing_is_stopped(self):
        await self.sign_in()
        for body in ({}, {"pin": "0000"}, {"pin": 4821}):
            self.assertEqual((await self.http.post("/api/command/unlock", json=body)).status, 403)
        self.assertEqual((await self.http.post("/api/command/unlock", json={"pin": PIN})).status, 403)
        self.assertTrue(self.car.state["locked"])

    async def test_unlock_and_lock(self):
        await self.sign_in()
        reply = await self.http.post("/api/command/unlock", json={"pin": PIN})
        self.assertFalse((await reply.json())["locked"])
        reply = await self.http.post("/api/command/lock", json={})
        self.assertTrue((await reply.json())["locked"])

    async def test_bad_commands_are_refused(self):
        await self.sign_in()
        self.assertEqual((await self.http.post("/api/command/close", json={})).status, 404)
        self.assertEqual((await self.http.post("/api/command/lock", data={"a": "b"})).status, 415)
        self.assertEqual((await self.http.post("/api/command/lock", json=[])).status, 400)
        for args in ({"temperature": 99}, {"temperature": True}, {"minutes": 12}, {"minutes": [10]}):
            self.assertEqual((await self.http.post("/api/command/climate_on", json=args)).status, 409)

    async def test_weak_settings_are_refused(self):
        for password, pin in (("short", PIN), (PASSWORD, ""), (PASSWORD, "12a4")):
            with self.assertRaises(SystemExit):
                make_app(self.car, password, pin)


LIVE = {
    "onlineState": 1, "elecPercent": 64, "enduranceMileage": 301, "totalMileage": 9000, "chargeState": 1,
    "fullHour": 1, "fullMinute": 20, "tirePressUnit": 1, "time": 1766600000,
    "leftFrontDoorLock": 2, "rightFrontDoorLock": 2, "leftRearDoorLock": 2, "rightRearDoorLock": 2,
    "leftFrontDoor": 0, "trunkLid": 0, "leftFrontWindow": 1,
}


class FakeByd:
    """Stands in for pybyd.BydClient, returning pyBYD's own data types."""

    plug = {"connectState": 1, "chargingState": 15}

    def __init__(self, live=LIVE, fails=None):
        self.live, self.fails, self.calls = live, fails, []

    async def get_vehicle_realtime(self, vin):
        self.calls.append("live")
        if self.live is None:
            raise errors.BydDataUnavailableError("asleep", code="x", endpoint="x")
        return VehicleRealtimeData.model_validate(self.live)

    async def get_hvac_status(self, vin):
        return HvacStatus.model_validate({"status": 2, "tempInCar": 18, "mainSettingTempNew": 22})

    async def get_charging_status(self, vin):
        return ChargingStatus.model_validate(self.plug)

    async def get_gps_info(self, vin):
        return GpsInfo.model_validate({"latitude": 52.1, "longitude": 4.9})

    def __getattr__(self, name):
        async def send(vin, **options):
            self.calls.append((name, options))
            if self.fails:
                raise self.fails
            return SimpleNamespace(success=True)
        return send


def real(client):
    car = RealCar(client)
    car.vin, car.controls = "TEST", True
    return car


class RealCarTest(unittest.IsolatedAsyncioTestCase):
    async def test_status_is_translated(self):
        status = await real(FakeByd()).status()
        expected = {"battery": 64, "range_km": 301, "locked": True, "charging": True, "minutes_to_full": 80,
                    "climate_on": False, "windows_open": False, "trunk_open": False, "tyre_unit": "bar",
                    "latitude": 52.1, "demo": False}
        self.assertEqual({k: status[k] for k in expected}, expected)

    async def test_one_open_lock_means_unlocked_and_missing_means_unknown(self):
        self.assertFalse((await real(FakeByd({**LIVE, "rightRearDoorLock": 1})).status())["locked"])
        bare = await real(FakeByd({"elecPercent": 50})).status()
        for key in ("locked", "windows_open", "trunk_open", "doors_open"):
            self.assertIsNone(bare[key], key)

    async def test_idle_plug_state_comes_from_the_charging_call(self):
        client = FakeByd({**LIVE, "chargeState": 15})
        for connected in (True, False):
            client.plug = {"connectState": int(connected), "chargingState": 15}
            status = await real(client).status()
            self.assertEqual((status["plugged_in"], status["charging"]), (connected, False))

    async def test_car_is_not_asked_too_often(self):
        client = FakeByd()
        car = real(client)
        for _ in range(3):
            await car.status(refresh=True)
        self.assertEqual(client.calls, ["live"])

    async def test_sleeping_car_keeps_old_data_and_its_age(self):
        client = FakeByd()
        car = real(client)
        first = await car.status()
        client.live, car.asked_at = None, float("-inf")
        later = await car.status()
        self.assertEqual((later["battery"], later["updated_at"]), (64, first["updated_at"]))
        self.assertTrue(later["warnings"])
        with self.assertRaises(CarError):
            await real(FakeByd(live=None)).status()

    async def test_every_command_exists_in_the_library(self):
        from pybyd import BydClient
        client = FakeByd()
        for name in COMMANDS:
            await real(client).command(name, {})
        for method, _ in client.calls:
            self.assertTrue(hasattr(BydClient, method), method)
        params = dict(client.calls)["start_climate"]["params"]
        self.assertEqual((params.temperature, params.time_span), (21, 2))

    async def test_failures_are_not_reported_as_success(self):
        car = real(FakeByd(fails=errors.BydRemoteControlError("x", code="x", endpoint="x")))
        await car.status()
        with self.assertRaises(CarError):
            await car.command("unlock", {})
        self.assertTrue(car.cache["locked"])

    async def test_wrong_byd_pin_turns_controls_off(self):
        client = FakeByd(fails=errors.BydControlPasswordError("x", code="x", endpoint="x"))
        car = real(client)
        for _ in range(3):
            with self.assertRaises(CarError):
                await car.command("lock", {})
        self.assertEqual(len(client.calls), 1)


class FakeOverdrive:
    """Stands in for OverDrive on the car's screen, using the replies its source code defines."""

    def __init__(self):
        self.jwt, self.logins, self.sent = "first", 0, []
        self.reply = {"success": True, "outcome": "success"}
        self.reply_status = 200
        self.state = {
            "success": True, "timestamp": 1766600000000, "doors": {"overall": 1, "scope": "vehicle"},
            "doorOpen": {"lf": False, "rf": False, "trunk": False}, "windowOpen": {"lf": True, "rf": False},
            "battery": {"soc": 58.5, "rangeKm": 290}, "odometer": {"totalKm": 8100},
            "climate": {"acOn": False, "insideTempC": 17, "setpointDriver": 22},
            "tyres": {"fl": {"kPa": 250}, "fr": {"kPa": 252}, "rl": {"available": False}, "available": True},
        }

    def app(self):
        app = web.Application()
        app.router.add_post("/auth/token", self.token)
        app.router.add_get("/api/vehicle/state", self.get(lambda: self.state))
        app.router.add_get("/status", self.get(lambda: {
            "vehicleDataReady": True, "charging": {"status": "IDLE", "charging": False, "plugged": True}}))
        app.router.add_get("/api/gps", self.get(lambda: {"location": {"lat": 42.6, "lng": 21.1, "hasLocation": True}}))
        app.router.add_post("/api/vehicle/{name}", self.command)
        return app

    async def token(self, request):
        self.logins += 1
        if (await request.json())["token"] != "code":
            return web.json_response({"success": False})
        return web.json_response({"success": True, "jwt": self.jwt})

    def allowed(self, request):
        return request.headers.get("Authorization") == f"Bearer {self.jwt}"

    def get(self, data):
        async def handler(request):
            return web.json_response(data()) if self.allowed(request) else web.json_response({}, status=401)
        return handler

    async def command(self, request):
        if not self.allowed(request):
            return web.json_response({}, status=401)
        self.sent.append((request.match_info["name"], await request.json()))
        return web.json_response(self.reply, status=self.reply_status)


class OverdriveCarTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.fake = FakeOverdrive()
        self.server = TestServer(self.fake.app())
        await self.server.start_server()
        self.addAsyncCleanup(self.server.close)
        self.car = await self.connect("code")

    async def connect(self, code):
        car = OverdriveCar(str(self.server.make_url("/")), code)
        await car.start()
        self.addAsyncCleanup(car.close)
        return car

    async def test_status_is_translated(self):
        status = await self.car.status()
        expected = {"battery": 58.5, "range_km": 290, "locked": True, "climate_on": False, "target_temp": 22,
                    "windows_open": True, "doors_open": False, "trunk_open": False, "plugged_in": True,
                    "charging": False, "tyres": [2.5, 2.5, None, None], "latitude": 42.6,
                    "updated_at": 1766600000, "can_start_charging": False, "warnings": []}
        self.assertEqual({k: status[k] for k in expected}, expected)
        self.assertEqual(set(status), set(await DemoCar().status()))

    async def test_lock_states(self):
        for overall, locked in ((1, True), (2, False), (-1, None)):
            self.fake.state["doors"] = {"overall": overall, "scope": "driver_door"}
            self.car.asked_at = float("-inf")
            status = await self.car.status()
            self.assertIs(status["locked"], locked)
            self.assertEqual(bool(status["warnings"]), overall == 1)

    async def test_commands_match_overdrive(self):
        await self.car.status()
        for name in COMMANDS - {"charge_start"}:
            await self.car.command(name, {"temperature": 20, "minutes": 10})
        sent = [f"{path} {body}" for path, body in self.fake.sent]
        for expected in (
            ("lock", {}), ("unlock", {}), ("find-car", {}), ("flash", {}),
            ("window", {"action": "vent"}), ("window", {"area": 0, "command": 2}),
            ("trunk", {"action": "open"}), ("trunk", {"action": "close"}), ("climate", {"action": "power_off"}),
            ("climate", {"action": "power_on", "temp": 20, "remoteDurationMinutes": 10, "autoOffMinutes": 10}),
        ):
            self.assertIn(f"{expected[0]} {expected[1]}", sent)
        self.assertEqual(len(sent), 10)
        with self.assertRaises(CarError):
            await self.car.command("charge_start", {})

    async def test_failures_are_not_reported_as_success(self):
        await self.car.status()
        for status, reply in ((200, {"success": False, "outcome": "accepted_unverified"}), (428, {}), (500, {}),
                              (200, {"success": False, "outcome": "blocked_driving"})):
            self.fake.reply_status, self.fake.reply = status, reply
            with self.assertRaises(CarError):
                await self.car.command("unlock", {})
            self.assertTrue(self.car.cache["locked"])

    async def test_signs_in_again_once_and_sends_the_command_once(self):
        await self.car.status()
        self.fake.jwt = "second"
        await self.car.command("lock", {})
        self.assertEqual((self.fake.logins, len(self.fake.sent)), (2, 1))

    async def test_refused_sign_in_pauses_then_recovers(self):
        car = await self.connect("wrong")
        for _ in range(3):
            with self.assertRaises(CarError):
                await car.status()
        self.assertEqual(self.fake.logins, 1)
        car.code, car.sign_in_after = "code", float("-inf")
        self.assertEqual((await car.status())["battery"], 58.5)

    async def test_offline_car_keeps_old_data(self):
        first = await self.car.status()
        await self.server.close()
        self.car.asked_at = float("-inf")
        later = await self.car.status()
        self.assertEqual((later["battery"], later["updated_at"]), (first["battery"], first["updated_at"]))
        self.assertTrue(later["warnings"])
        with self.assertRaises(CarError):
            await self.car.command("lock", {})

    def test_access_code_is_only_sent_privately(self):
        for good in ("http://100.101.102.103:8080", "http://192.168.1.5:8080", "https://car.example.com"):
            self.assertEqual(check_url(good), good)
        for bad in ("", "http://car.example.com", "http://8.8.8.8:8080", "ftp://192.168.1.5", "https://"):
            with self.assertRaises(CarError):
                check_url(bad)


if __name__ == "__main__":
    unittest.main()
