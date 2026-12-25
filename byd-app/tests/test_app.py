"""Run with: python -m unittest discover tests"""

import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

from aiohttp.test_utils import TestClient, TestServer

sys.path.insert(0, str(Path(__file__).parent.parent))

from pybyd import exceptions as errors
from pybyd.models.charging import ChargingStatus
from pybyd.models.gps import GpsInfo
from pybyd.models.hvac import HvacStatus
from pybyd.models.realtime import VehicleRealtimeData

from cars import CarError, DemoCar, RealCar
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
        from cars import COMMANDS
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


if __name__ == "__main__":
    unittest.main()
