"use strict";
// A simulated car inside the browser, so the interface can be tried without a server.
{
const car = {
  demo: true, controls: true, can_start_charging: true, name: "Sealion 7", battery: 72, range_km: 338, odometer_km: 12480,
  locked: true, climate_on: false, target_temp: 21, inside_temp: 14, outside_temp: 6,
  plugged_in: true, charging: false, charge_kw: null, minutes_to_full: null,
  windows_open: false, trunk_open: false, doors_open: false, tyres: [2.5, 2.5, 2.6, 2.6], tyre_unit: "bar",
  latitude: 52.3702, longitude: 4.8952, warnings: [],
};
const changes = {
  lock: {locked: true}, unlock: {locked: false}, climate_off: {climate_on: false},
  windows_open: {windows_open: true}, windows_close: {windows_open: false},
  trunk_open: {trunk_open: true}, trunk_close: {trunk_open: false},
  charge_start: {charging: true, charge_kw: 11, minutes_to_full: 135},
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const status = () => ({...car, updated_at: Date.now() / 1000});
window.carApi = {
  async status(refresh) { if (refresh) await wait(900); return status(); },
  async command(name, args) {
    if (["unlock", "windows_open", "trunk_open"].includes(name) && args.pin !== "1234")
      throw Object.assign(new Error("That's not right. The demo PIN is 1234."), {status: 403});
    await wait(1200);
    Object.assign(car, name === "climate_on" ? {climate_on: true, target_temp: args.temperature} : changes[name]);
    return status();
  },
};
}
