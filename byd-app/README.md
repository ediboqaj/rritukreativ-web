# My Sealion 7

A private phone app for a BYD Sealion 7 (Sealion 07). It shows battery, range, tyres, climate,
charging and location, and can lock, unlock, heat or cool, sound the horn, flash the lights, vent
the windows, open the trunk and start charging.

There are two ways to reach a real car. **Which one depends on where the car was sold.**

| Car | Setting | Path |
|---|---|---|
| Built for China, imported | `CAR_MODE=overdrive` | Phone → your server → OverDrive on the car's screen |
| Sold in Europe or elsewhere outside China | `CAR_MODE=byd` | Phone → your server → BYD's cloud → car |

An imported Chinese car isn't registered with BYD's overseas cloud, so the second way can't work for it.

Neither way is official. [OverDrive](https://github.com/yash-srivastava/Overdrive-release) is an open-source
app for BYD screens, and [pyBYD](https://pypi.org/project/pybyd/) is an unofficial library. Either can stop
working after a BYD update, and using them may affect your warranty. Always carry your key.

**Tested so far:** the simulated car, and both real-car modes against stand-ins built from the source code of
OverDrive (25 December 2026) and pyBYD 0.0.98. Neither has been run against a real car yet.

## Try it with the simulated car

Needs Python 3.11 or newer.

    python -m venv .venv
    .venv/bin/pip install -r requirements.txt      # Windows: .venv\Scripts\pip
    cp .env.example .env                           # then set APP_PASSWORD and APP_PIN
    .venv/bin/python server.py

Open http://localhost:8080. (In Safari, set `APP_INSECURE_HTTP=1` for the demo.)

## Connect an imported Chinese car

You need internet in the car that stays on while it is parked. The car's Chinese SIM may not work in Europe;
a phone hotspot leaves with you, so use a 4G router or a local SIM in a USB modem.

1. **Install OverDrive on the car's screen** by following its
   [setup guide](https://www.overdrive.qd.je/guide/). It needs Wireless ADB, which some BYD software versions
   block. Do this parked, and don't update or change the car's own software for it.
2. **Test it on its own first.** Open its dashboard from your phone on the same Wi-Fi. If it can't read the car
   or lock it there, this app can't either.
3. **Turn on Tailscale** in OverDrive and install Tailscale on your server and phone, all with one account. Don't
   use the public tunnels (Cloudflared, Zrok) for this.
4. In `.env`, set `CAR_MODE=overdrive`, `OVERDRIVE_URL` (the car's Tailscale address with port 8080) and
   `OVERDRIVE_CODE` (the access code OverDrive shows). Restart `server.py`.
5. Stand next to the car with the key in your hand. Compare the battery, range and lock state first, then try
   flash, lock and unlock.
6. Switch the car off, wait an hour and try again. This shows whether your car keeps OverDrive reachable while
   parked. Check the 12 V battery over the first few days: staying awake uses it.

Not available this way: starting a charge, because OverDrive does that through BYD's cloud.

## Connect a car sold outside China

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
