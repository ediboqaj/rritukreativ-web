"use strict";
{
const $ = id => document.getElementById(id);

// The browser demo sets window.carApi. Otherwise the app talks to server.py.
class ApiError extends Error { constructor(message, status) { super(message); this.status = status; } }
async function call(path, body) {
  let response;
  try {
    response = await fetch(path, body === undefined ? {} : {
      method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body),
    });
  } catch { throw new ApiError("Can't reach the app's server. Check your connection.", 0); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || "Something went wrong on the server.", response.status);
  return data;
}
const api = window.carApi || {
  login: password => call("api/login", {password}),
  logout: () => call("api/logout", {}),
  status: refresh => call("api/status" + (refresh ? "?refresh=1" : "")),
  command: (name, args) => call("api/command/" + name, args),
};

let car = null, busy = null, target = null, offline = "";

const num = (v, unit = "") => v == null ? "–" : Math.round(v).toLocaleString() + unit;
const either = (v, yes, no) => v == null ? "Unknown" : v ? yes : no;
const duration = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
const text = (id, value) => { $(id).textContent = value; };

function ago(seconds) {
  const m = Math.max(0, Math.floor((Date.now() / 1000 - seconds) / 60));
  return m < 1 ? "Updated just now" : m < 60 ? `Updated ${m} min ago` : `Updated ${Math.floor(m / 60)} h ago`;
}

function show() {
  if (!car) return;
  text("name", car.name);
  text("updated", busy === "refresh" ? "Asking the car…" : ago(car.updated_at));
  text("battery", num(car.battery, "%"));
  text("range", num(car.range_km, " km"));
  text("facts", [car.inside_temp != null && `${num(car.inside_temp)}° inside`, car.outside_temp != null && `${num(car.outside_temp)}° outside`,
    car.odometer_km != null && `${num(car.odometer_km)} km driven`].filter(Boolean).join("  ·  "));

  $("tyres").replaceChildren(...["Front left", "Front right", "Rear left", "Rear right"].flatMap((place, i) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = place;
    dd.textContent = car.tyres[i] == null ? "–" : `${car.tyres[i]} ${car.tyre_unit}`;
    return [dt, dd];
  }));
  $("car").classList.toggle("windows", car.windows_open === true);
  $("car").classList.toggle("trunk", car.trunk_open === true);

  const notes = [...car.warnings];
  if (car.demo) notes.unshift(window.carApi ? "Demo with made-up data. The app PIN is 1234." : "Demo car with made-up data.");
  else if (!car.controls) notes.unshift("Read-only: controls are off on the server.");
  if (offline) notes.unshift(offline);
  text("notice", notes.join(" "));
  $("notice").hidden = !notes.length;

  // If the lock state is unknown, offer locking: that is the safe direction.
  const unlocked = car.locked === false;
  $("lock").classList.toggle("unlocked", unlocked);
  text("lock-state", either(car.locked, "Locked", "Unlocked"));
  text("lock-action", busy === "lock" ? "Locking…" : busy === "unlock" ? "Unlocking…" : car.locked ? "Tap to unlock" : "Tap to lock");

  text("climate-state", either(car.climate_on, `On, set to ${num(car.target_temp)}°`, "Off"));
  text("target", `${target}°`);
  $("cooler").disabled = target <= 17;
  $("warmer").disabled = target >= 31;
  text("climate", busy === "climate_on" ? "Starting…" : busy === "climate_off" ? "Stopping…" : car.climate_on ? "Stop climate" : "Start climate");

  const power = [car.charge_kw > 0 && `${car.charge_kw} kW`, car.minutes_to_full > 0 && `${duration(car.minutes_to_full)} left`].filter(Boolean);
  text("charge-state", car.charging ? ["Charging", ...power].join(", ") : either(car.plugged_in, "Plugged in, not charging", "Not plugged in"));
  $("bar").style.width = `${car.battery ?? 0}%`;
  $("charge").hidden = !car.can_start_charging;
  text("charge-hint", car.can_start_charging ? "BYD can't stop a charge remotely. Unlock the car to unplug it."
    : "Charging starts when you plug in. Starting or stopping it from here isn't possible.");
  text("charge", busy === "charge_start" ? "Starting…" : "Start charging");

  text("windows-state", either(car.windows_open, "Open", "Closed"));
  text("windows", car.windows_open ? "Close" : "Vent");
  text("trunk-state", either(car.trunk_open, "Open", "Closed"));
  text("trunk-button", car.trunk_open ? "Close" : "Open");
  text("doors-state", either(car.doors_open, "Open", "Closed"));

  const located = car.latitude != null && car.longitude != null;
  text("place", located ? `Parked near ${car.latitude.toFixed(4)}, ${car.longitude.toFixed(4)}` : "Location unavailable");
  $("map").hidden = !located;
  if (located) $("map").href = `https://www.google.com/maps/search/?api=1&query=${car.latitude},${car.longitude}`;

  for (const b of document.querySelectorAll("#lock,#climate,#windows,#trunk-button,[data-cmd]")) b.disabled = !car.controls || !!busy;
  $("charge").disabled ||= car.charging === true || car.plugged_in === false;
  $("refresh").disabled = !!busy;
}

let toastTimer;
function toast(message) {
  text("toast", message);
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 5000);
}

function signIn(open) {
  $("login").hidden = !open;
  $("app").hidden = open;
  if (open) { car = null; $("ask").close(); $("password").focus(); }
}

async function load(refresh = false) {
  if (busy) return;
  if (refresh) { busy = "refresh"; show(); }
  try {
    car = await api.status(refresh);
    target ??= Math.min(31, Math.max(17, Math.round(car.target_temp ?? 21)));
    offline = "";
    signIn(false);
  } catch (error) {
    if (error.status === 401) signIn(true);
    else if (car) offline = error.message;
    else { signIn(false); text("updated", "No data yet"); text("notice", error.message); $("notice").hidden = false; }
  }
  if (refresh) busy = null;
  show();
}

const done = {
  lock: "Car locked", unlock: "Car unlocked", climate_on: "Climate started", climate_off: "Climate stopped",
  find: "Horn sounded", flash: "Lights flashed", windows_open: "Windows vented", windows_close: "Windows closed",
  trunk_open: "Trunk opened", trunk_close: "Trunk closed", charge_start: "Charging started",
};

// Returns the error, if any, so the PIN dialog can show it.
async function send(name, args = {}, button) {
  if (busy) return;
  busy = name;
  button?.classList.add("busy");
  show();
  let problem;
  try {
    car = await api.command(name, args);
    toast(done[name]);
  } catch (error) {
    problem = error;
    if (error.status === 401) signIn(true);
    else if (error.status !== 403) toast(error.message);
  }
  busy = null;
  button?.classList.remove("busy");
  show();
  return problem;
}

const questions = {
  unlock: ["Unlock the car?", "Anyone near the car will be able to get in.", "Unlock"],
  windows_open: ["Open the windows?", "All windows open slightly.", "Vent"],
  trunk_open: ["Open the trunk?", "Make sure there is room behind the car.", "Open"],
};
let asking = null;
function ask(name, button) {
  asking = {name, button};
  const [title, detail, ok] = questions[name];
  text("ask-title", title); text("ask-text", detail); text("ask-ok", ok); text("ask-error", "");
  $("pin").value = "";
  $("ask").showModal();
}
$("ask-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (busy) return;
  const {name, button} = asking;
  $("ask-ok").disabled = true;
  const problem = await send(name, {pin: $("pin").value}, button);
  $("ask-ok").disabled = false;
  $("pin").value = "";
  if (problem?.status === 403) { text("ask-error", problem.message); $("pin").focus(); }
  else $("ask").close();
});
$("ask-cancel").addEventListener("click", () => $("ask").close());

$("lock").addEventListener("click", e => car.locked ? ask("unlock", e.currentTarget) : send("lock", {}, e.currentTarget));
$("windows").addEventListener("click", e => car.windows_open ? send("windows_close", {}, e.currentTarget) : ask("windows_open", e.currentTarget));
$("trunk-button").addEventListener("click", e => car.trunk_open ? send("trunk_close", {}, e.currentTarget) : ask("trunk_open", e.currentTarget));
$("climate").addEventListener("click", e => car.climate_on ? send("climate_off", {}, e.currentTarget)
  : send("climate_on", {temperature: target, minutes: Number(document.querySelector("[name=minutes]:checked").value)}, e.currentTarget));
for (const b of document.querySelectorAll("[data-cmd]")) b.addEventListener("click", () => send(b.dataset.cmd, {}, b));
$("cooler").addEventListener("click", () => { target--; show(); });
$("warmer").addEventListener("click", () => { target++; show(); });
$("refresh").addEventListener("click", () => load(true));
$("logout").hidden = !api.logout;
$("logout").addEventListener("click", async () => {
  try { await api.logout(); signIn(true); } catch (error) { toast(error.message); }
});
$("login").addEventListener("submit", async event => {
  event.preventDefault();
  text("login-error", "");
  try { await api.login($("password").value); $("password").value = ""; await load(); }
  catch (error) { text("login-error", error.message); }
});

for (const m of [10, 15, 20, 25, 30]) {
  const label = document.createElement("label"), input = document.createElement("input");
  Object.assign(input, {type: "radio", name: "minutes", id: "minutes-" + m, value: m, checked: m === 15});
  label.append(input, String(m));
  $("minutes").append(label);
}

const refreshIfSeen = () => { if (!document.hidden && $("login").hidden) load(); };
document.addEventListener("visibilitychange", refreshIfSeen);
setInterval(refreshIfSeen, 60000);
load();
}
