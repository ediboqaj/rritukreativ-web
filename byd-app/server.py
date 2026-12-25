"""Private phone app for a BYD Sealion 7: serves the page and guards the car."""

import hmac
import logging
import os
import secrets
import time
from pathlib import Path

from aiohttp import web

from cars import COMMANDS, NEEDS_PIN, CarError, DemoCar, OverdriveCar, RealCar

HERE = Path(__file__).parent
STATIC = HERE / "static"
COOKIE = "session"
SESSION_SECONDS = 30 * 24 * 3600
log = logging.getLogger("server")
CAR = web.AppKey("car", object)
HTTPS = web.AppKey("https", bool)
SESSIONS = web.AppKey("sessions", dict)
PASSWORD = web.AppKey("password", object)
PIN = web.AppKey("pin", object)


class Secret:
    """A password or PIN that stops accepting guesses after too many mistakes."""

    def __init__(self, value, tries, pause):
        self.value, self.tries, self.pause = value.encode(), tries, pause
        self.failed, self.locked_until = 0, 0.0

    def check(self, guess):
        """None if correct, otherwise the message to show."""
        now = time.monotonic()
        if now < self.locked_until:
            return f"Too many tries. Wait {int((self.locked_until - now) // 60) + 1} min."
        if isinstance(guess, str) and hmac.compare_digest(guess.encode(), self.value):
            self.failed = 0
            return None
        self.failed += 1
        if self.failed >= self.tries:
            self.failed, self.locked_until = 0, now + self.pause
        return "That's not right. Try again."


def problem(message, status):
    return web.json_response({"error": message}, status=status)


async def read_json(request):
    # Requiring JSON also stops other websites from posting forms at the app.
    if request.content_type != "application/json":
        raise web.HTTPUnsupportedMediaType
    try:
        body = await request.json()
    except ValueError:
        raise web.HTTPBadRequest from None
    if not isinstance(body, dict):
        raise web.HTTPBadRequest
    return body


@web.middleware
async def guard(request, handler):
    if request.path.startswith("/api/") and request.path != "/api/login":
        token = request.cookies.get(COOKIE, "")
        if request.app[SESSIONS].get(token, 0) < time.time():
            request.app[SESSIONS].pop(token, None)
            return problem("Please sign in.", 401)
    return await handler(request)


async def add_headers(request, response):
    response.headers.update({
        "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "no-store" if request.path.startswith("/api/") else "no-cache",
    })


async def login(request):
    body = await read_json(request)
    error = request.app[PASSWORD].check(body.get("password"))
    if error:
        return problem(error, 403)
    sessions, now = request.app[SESSIONS], time.time()
    for old in [t for t, end in sessions.items() if end < now]:
        del sessions[old]
    token = secrets.token_urlsafe(32)
    sessions[token] = now + SESSION_SECONDS
    response = web.json_response({"ok": True})
    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="Strict",
                        secure=request.app[HTTPS], path="/")
    return response


async def logout(request):
    request.app[SESSIONS].pop(request.cookies.get(COOKIE), None)
    response = web.json_response({"ok": True})
    response.del_cookie(COOKIE, path="/")
    return response


async def status(request):
    try:
        return web.json_response(await request.app[CAR].status(refresh="refresh" in request.query))
    except CarError as error:
        return problem(str(error), 503)


async def command(request):
    name = request.match_info["name"]
    if name not in COMMANDS:
        return problem("Unknown command.", 404)
    body = await read_json(request)
    if name in NEEDS_PIN:
        error = request.app[PIN].check(body.get("pin"))
        if error:
            return problem(error, 403)
    try:
        await request.app[CAR].command(name, body)
        log.info("Command done: %s", name)
        return web.json_response(await request.app[CAR].status())
    except CarError as error:
        return problem(str(error), 409)


def make_app(car, password, pin, https=True):
    if len(password) < 12:
        raise SystemExit("Set APP_PASSWORD to 12 characters or more.")
    if not (pin.isascii() and pin.isdigit() and 4 <= len(pin) <= 8):
        raise SystemExit("Set APP_PIN to 4 to 8 digits.")
    app = web.Application(middlewares=[guard], client_max_size=4096)
    app[CAR], app[HTTPS], app[SESSIONS] = car, https, {}
    app[PASSWORD] = Secret(password, tries=5, pause=300)
    app[PIN] = Secret(pin, tries=3, pause=600)
    app.on_response_prepare.append(add_headers)

    async def run_car(_):
        try:
            await car.start()
            yield
        finally:
            await car.close()

    app.cleanup_ctx.append(run_car)
    app.router.add_post("/api/login", login)
    app.router.add_post("/api/logout", logout)
    app.router.add_get("/api/status", status)
    app.router.add_post("/api/command/{name}", command)

    async def index(_):
        return web.FileResponse(STATIC / "index.html")

    app.router.add_get("/", index)
    app.router.add_static("/", STATIC)
    return app


def load_env():
    file = HERE / ".env"
    if file.exists():
        for line in file.read_text().splitlines():
            key, sep, value = line.strip().partition("=")
            if sep and not key.startswith("#"):
                os.environ.setdefault(key.strip(), value.strip())


def main():
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    load_env()
    env = os.environ.get
    mode = env("CAR_MODE", "demo")
    if mode not in ("demo", "overdrive", "byd"):
        raise SystemExit("CAR_MODE must be demo, overdrive or byd.")
    insecure = env("APP_INSECURE_HTTP") == "1"
    if insecure and mode != "demo":
        raise SystemExit("APP_INSECURE_HTTP is for the demo only. Use HTTPS with a real car.")
    try:
        car = {
            "demo": DemoCar,
            "byd": RealCar,
            "overdrive": lambda: OverdriveCar(env("OVERDRIVE_URL", ""), env("OVERDRIVE_CODE", ""),
                                              env("CAR_NAME") or "Sea Lion 07"),
        }[mode]()
    except CarError as error:
        raise SystemExit(str(error)) from None
    app = make_app(car, env("APP_PASSWORD", ""), env("APP_PIN", ""), https=not insecure)
    # No access log: it would add nothing useful and record when you use the car.
    web.run_app(app, host=env("HOST") or "127.0.0.1", port=int(env("PORT") or 8080), access_log=None)


if __name__ == "__main__":
    main()
