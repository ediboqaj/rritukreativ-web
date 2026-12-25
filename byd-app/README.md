# My Sealion 7

A private phone app for a BYD Sealion 7 (Sealion 07). It shows battery, range, tyres, climate,
charging and location, and can lock, unlock, heat or cool, sound the horn, flash the lights, vent
the windows, open the trunk and start charging.

    Phone → server.py (yours) → BYD cloud → car

BYD has no public API for this. The app uses [pyBYD](https://pypi.org/project/pybyd/), an
unofficial library. BYD can change or block it at any time, and using it may breach their terms.
Keep the official app and your key with you.

**Tested so far:** the simulated car, and the real-car code against fake replies. It has not yet
been run against a real car.

## Try it with the simulated car

Needs Python 3.11 or newer.

    python -m venv .venv
    .venv/bin/pip install -r requirements.txt      # Windows: .venv\Scripts\pip
    cp .env.example .env                           # then set APP_PASSWORD and APP_PIN
    .venv/bin/python server.py

Open http://localhost:8080. (In Safari, set `APP_INSECURE_HTTP=1` for the demo.)

## Connect the real car

1. Create a second BYD account and share the car with it from your main one. Two apps on one
   account sign each other out.
2. Set a control PIN in the BYD app.
3. In `.env`, set `CAR_MODE=byd`, `BYD_USERNAME`, `BYD_PASSWORD`, `BYD_COUNTRY_CODE` and
   `BYD_TIME_ZONE`. Leave `BYD_CONTROL_PIN` empty at first: the app is then read-only.
4. Restart, and compare the numbers with the BYD app.
5. Add `BYD_CONTROL_PIN` and restart. Stand next to the car with the key and try flash, then
   lock, then the rest.

The defaults are for Europe. Other regions also need `BYD_BASE_URL`.

## Use it from your phone

Run it on something that is always on, such as a Raspberry Pi or a small server. The simplest safe
way to reach it is [Tailscale](https://tailscale.com/kb/1312/serve), a private network between your
own devices: install it on both, then run `tailscale serve 8080` on the server. That gives you an
HTTPS address only your devices can open. Avoid putting the app on the open internet.

Open that address on the phone, then **Share → Add to Home Screen** (iPhone) or
**⋮ → Add to Home screen** (Android).

With Docker:

    docker build -t sealion .
    docker run -d --restart unless-stopped --env-file .env -e HOST=0.0.0.0 -p 127.0.0.1:8080:8080 sealion

## Security

- BYD logins stay on the server and are never sent to the phone.
- Unlock, windows and trunk ask for the app PIN every time. Three wrong PINs pause them for
  10 minutes; five wrong passwords pause sign-in for 5.
- A sign-in lasts 30 days. Restarting the server signs everyone out, so do that if you lose the phone.
- `.env` holds your secrets. It is ignored by git; keep it that way.

## Good to know

- BYD's cloud cannot stop a charge, so there is no stop button.
- The car is asked for news at most once a minute, or every 15 seconds with the refresh button.
- "The car didn't confirm this" means the result is unknown. Check the car before trying again.

## Files

    server.py   sign-in, PIN and the web API
    cars.py     the simulated car and the real one
    static/     the phone interface
    demo/       a simulated car inside the browser, for showing the interface without a server
    tests/      python -m unittest discover tests
