// The courier aircraft: throttle, bank, pitch, stall and the lanterns slung under her wings.
import { CFG } from './config.js';

export function newPlane() {
  return {
    x: 0, z: 0, alt: 240,
    heading: 0, speed: CFG.plane.cruiseSpeed,
    bank: 0, pitch: 0, throttle: 0.55,
    fuel: CFG.sortie.fuelStart, hull: CFG.sortie.hullStart,
    lanterns: 6, stalled: false, shake: 0, prop: 0,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function stepPlane(p, input, dt) {
  const P = CFG.plane;
  if (input.throttleUp) p.throttle = clamp(p.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) p.throttle = clamp(p.throttle - dt * 0.55, 0, 1);

  const targetSpeed = P.minSpeed + p.throttle * (P.maxSpeed - P.minSpeed)
    - Math.max(0, p.pitch) * 46 + Math.min(0, p.pitch) * 30;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * (0.35 + P.dragToCruise));

  const bankTarget = input.bank * P.bankMax;
  p.bank += (bankTarget - p.bank) * Math.min(1, dt * P.bankRate);
  const turnAuthority = clamp(p.speed / P.cruiseSpeed, 0.45, 1.25);
  p.heading += Math.sin(p.bank) * P.turnRate * turnAuthority * dt;

  const pitchTarget = input.pitch * P.pitchMax;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * P.pitchRate);

  p.stalled = p.speed < P.stallSpeed && p.alt > P.floor + 30;
  const climb = Math.sin(p.pitch) * P.climbRate * clamp(p.speed / P.cruiseSpeed, 0.3, 1.3)
    - (p.stalled ? 42 : 0) - Math.abs(Math.sin(p.bank)) * 7;
  p.alt = clamp(p.alt + climb * dt, 0, P.ceiling);

  const dist = p.speed * dt * 2.1;
  p.x += Math.sin(p.heading) * dist;
  p.z += Math.cos(p.heading) * dist;
  p.prop += dt * (14 + p.throttle * 46);
  p.shake = Math.max(0, p.shake - dt * 2.2);

  const burn = CFG.sortie.fuelBurn + (p.throttle > 0.8 ? CFG.sortie.fuelBurnBoost : 0);
  p.fuel = Math.max(0, p.fuel - burn * dt * (0.4 + p.throttle));
  if (p.fuel <= 0) {
    p.throttle = 0;
    p.alt = Math.max(0, p.alt - 16 * dt);
  }
  return p;
}

export function headingDeg(p) {
  const deg = Math.round(((p.heading * 180 / Math.PI) % 360 + 360) % 360);
  return deg === 0 ? 360 : deg;
}

export function bearingTo(p, tx, tz) {
  const want = Math.atan2(tx - p.x, tz - p.z);
  let diff = want - p.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
