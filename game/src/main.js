// Lentera Selat: a lantern courier flies the archipelago strait at dusk.
// Three missions in one sortie — thread the sky-rings, light two villages,
// then land on the home runway before the light goes.
import { CFG, MISSIONS } from './config.js';
import { buildWorld, wrapWorld } from './world.js';
import { newPlane, stepPlane } from './aircraft.js';
import { drawScene } from './render.js';
import { drawHud, drawMenu, drawEnd, drawPaused } from './hud.js';
import { makeInput } from './input.js';
import { initAudio, engineSound, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const state = {
  mode: 'menu', time: 0, best: 0,
  plane: newPlane(), world: buildWorld(),
  missionIndex: 0, missionDone: 0, score: 0,
  timeLeft: 240, drops: [], particles: [],
  stats: { rings: 0, delivered: 0 },
  message: null, won: false, endLine: '',
  target: null, targetRing: null, showPlane: true,
  warnCooldown: 0,
};

function say(text, seconds = 2.6) {
  state.message = { text, until: state.time + seconds };
}

function burst(x, y, color, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 150;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      r: 2 + Math.random() * 3.4, life: 1, color,
    });
  }
}

function currentTarget() {
  const { world, missionIndex } = state;
  if (missionIndex === 0) {
    const ring = world.rings.find((r) => !r.taken);
    state.targetRing = ring || null;
    return ring ? { x: ring.x, z: ring.z } : null;
  }
  state.targetRing = null;
  if (missionIndex === 1) {
    const village = world.villages.find((v) => !v.lit);
    return village ? { x: village.x, z: village.z } : null;
  }
  if (missionIndex === 2) return { x: world.runway.x, z: world.runway.z };
  return null;
}

function advanceMission() {
  state.missionIndex += 1;
  state.missionDone = 0;
  if (state.missionIndex < MISSIONS.length) {
    say(MISSIONS[state.missionIndex].brief, 3.6);
    sfx.delivered();
  }
}

function endSortie(won, line) {
  state.mode = 'end';
  state.won = won;
  state.endLine = line;
  state.best = Math.max(state.best, state.score);
  if (won) sfx.win(); else sfx.lose();
}

function startSortie() {
  state.plane = newPlane();
  state.world = buildWorld();
  state.missionIndex = 0;
  state.missionDone = 0;
  state.score = 0;
  state.timeLeft = 240;
  state.drops = [];
  state.particles = [];
  state.stats = { rings: 0, delivered: 0 };
  state.mode = 'playing';
  say('Thread the glowing rings down the strait', 3.4);
}

function dropLantern() {
  const p = state.plane;
  if (state.mode !== 'playing' || p.lanterns <= 0) return;
  p.lanterns -= 1;
  state.drops.push({ x: p.x, z: p.z, alt: p.alt - 12, vx: Math.sin(p.heading) * p.speed * 0.55, vz: Math.cos(p.heading) * p.speed * 0.55 });
  sfx.drop();
}

function checkRings() {
  const p = state.plane;
  for (const ring of state.world.rings) {
    if (ring.taken) continue;
    const d = Math.hypot(ring.x - p.x, ring.z - p.z, (ring.alt - p.alt) * 1.4);
    if (d < CFG.sortie.ringRadius + 42) {
      ring.taken = true;
      state.stats.rings += 1;
      state.score += CFG.sortie.ringScore;
      p.fuel = Math.min(100, p.fuel + 13);
      burst(CFG.view.w / 2, 330, '#ffd166', 34);
      sfx.ring();
      if (state.missionIndex === 0) {
        state.missionDone += 1;
        say(`Ring lit! ${state.missionDone} of ${MISSIONS[0].goal}  (+${CFG.sortie.ringScore}, fuel topped up)`);
        if (state.missionDone >= MISSIONS[0].goal) advanceMission();
      } else {
        say(`Bonus ring  (+${CFG.sortie.ringScore})`);
      }
    }
  }
}

function checkDrops(dt) {
  for (const drop of state.drops) {
    drop.alt -= 62 * dt;
    drop.x += drop.vx * dt;
    drop.z += drop.vz * dt;
    drop.vx *= 0.985; drop.vz *= 0.985;
    if (drop.alt > 8) continue;
    drop.alt = 8;
    if (drop.landed) continue;
    drop.landed = true;
    const village = state.world.villages.find((v) => !v.lit
      && Math.hypot(v.x - drop.x, v.z - drop.z) < CFG.sortie.deliveryRadius);
    if (village) {
      village.lit = true;
      state.stats.delivered += 1;
      state.score += CFG.sortie.deliveryScore;
      burst(CFG.view.w / 2, 470, '#ffc46b', 40);
      sfx.delivered();
      if (state.missionIndex === 1) {
        state.missionDone += 1;
        say(`Village lit! ${state.missionDone} of ${MISSIONS[1].goal}  (+${CFG.sortie.deliveryScore})`, 3.2);
        if (state.missionDone >= MISSIONS[1].goal) advanceMission();
      } else {
        say(`A village glows below  (+${CFG.sortie.deliveryScore})`);
      }
    } else {
      say('The lantern fizzles into the sea…');
    }
  }
  state.drops = state.drops.filter((d) => !d.landed || state.time < (d.fadeAt || (d.fadeAt = state.time + 2)));
}

function checkHazards(dt) {
  const p = state.plane;
  for (const spire of state.world.spires) {
    if (Math.hypot(spire.x - p.x, spire.z - p.z) < spire.r + 26 && p.alt < spire.h) {
      p.hull -= 26;
      p.shake = 1;
      p.x += (p.x < spire.x ? -1 : 1) * 90;
      p.alt = Math.min(CFG.plane.ceiling, spire.h + 60);
      burst(CFG.view.w / 2, 500, '#ff9a8a', 30);
      sfx.bump();
      say('Rock spire! Hull damaged');
    }
  }
  for (const cloud of state.world.clouds) {
    if (!cloud.storm) continue;
    const d = Math.hypot(cloud.x - p.x, cloud.z - p.z, (cloud.alt - p.alt) * 1.6);
    if (d < cloud.r * 0.8) {
      p.shake = Math.max(p.shake, 0.55);
      p.hull -= 3.2 * dt;
      if (state.time > state.warnCooldown) {
        state.warnCooldown = state.time + 4;
        say('Storm cloud — turbulence is tearing at the wings');
        sfx.warn();
      }
    }
  }
  if (p.hull <= 0) endSortie(false, 'The courier came apart over the strait.');
}

function checkGround() {
  const p = state.plane;
  const r = state.world.runway;
  const overRunway = Math.abs(p.x - r.x) < r.width * 0.75
    && p.z > r.z - r.length / 2 && p.z < r.z + r.length / 2;
  if (p.alt > CFG.plane.floor) return;
  if (state.missionIndex === 2 && overRunway) {
    const headingError = Math.abs(Math.sin(p.heading));
    if (p.speed < 98 && headingError < 0.38 && p.pitch > -0.34) {
      state.score += CFG.sortie.landingScore
        + Math.round(p.fuel * 4) + Math.round(state.timeLeft * 2);
      burst(CFG.view.w / 2, 560, '#8ad8a8', 46);
      endSortie(true, 'Touchdown on the home strip, lanterns lit behind you.');
    } else {
      p.hull -= 30;
      p.shake = 1;
      p.alt = 120;
      p.speed = Math.max(p.speed, 110);
      sfx.bump();
      say(p.speed >= 98 ? 'Too fast to land — go around!' : 'Rough touchdown — go around!');
      if (p.hull <= 0) endSortie(false, 'The runway won that argument.');
    }
    return;
  }
  if (overRunway && p.alt <= CFG.plane.floor) {
    p.fuel = 100;
    p.alt = CFG.plane.floor + 26;
    say('Low pass over the strip — fuel topped up');
    return;
  }
  // Skimming the sea hurts; the courier bounces back into the air once or twice.
  p.hull -= 18;
  p.shake = 1;
  p.alt = 110;
  p.pitch = 0.22;
  burst(CFG.view.w / 2, 600, '#9ad8ff', 30);
  sfx.bump();
  say('You skimmed the sea! Climb!');
  if (p.hull <= 0) endSortie(false, 'The sea kept the lanterns this time.');
}

function update(dt) {
  state.time += dt;
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 130 * dt; pt.life -= dt * 1.15;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  if (state.mode === 'menu') {
    // The menu backdrop flies itself down the strait.
    state.plane.heading = Math.sin(state.time * 0.16) * 0.24;
    state.plane.bank = Math.sin(state.time * 0.16 + 0.6) * 0.3;
    state.plane.z += 130 * dt;
    state.plane.alt = 250 + Math.sin(state.time * 0.5) * 26;
    wrapWorld(state.world, state.plane);
    return;
  }
  if (state.mode !== 'playing') return;

  stepPlane(state.plane, input, dt);
  wrapWorld(state.world, state.plane);
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    endSortie(false, 'Darkness closed over the strait mid-sortie.');
    return;
  }
  checkRings();
  checkDrops(dt);
  checkHazards(dt);
  if (state.mode === 'playing') checkGround();
  state.target = currentTarget();
  engineSound(state.plane.throttle, state.plane.speed, true);
}

function render() {
  state.target = currentTarget();
  drawScene(ctx, state);
  if (state.mode === 'playing' || state.mode === 'paused') drawHud(ctx, state);
  if (state.mode === 'menu') drawMenu(ctx, state);
  if (state.mode === 'end') drawEnd(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
}

const input = makeInput(canvas, {
  onFirstInput: () => initAudio(),
  onDrop: () => dropLantern(),
  onConfirm: () => {
    if (state.mode === 'menu' || state.mode === 'end') startSortie();
  },
  onPointerDown: () => {
    if (state.mode === 'menu' || state.mode === 'end') startSortie();
  },
  onPause: () => {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
  },
  onMute: () => say(toggleMute() ? 'Sound off' : 'Sound on', 1.4),
  onRestart: () => { if (state.mode !== 'menu') startSortie(); },
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'playing') state.mode = 'paused';
});

// Deterministic screenshot poses: real gameplay states, staged for the dossier.
function stageShot(name) {
  startSortie();
  const p = state.plane;
  if (name === 'cover') {
    p.z = 880; p.alt = 228; p.heading = 0.08; p.bank = 0.34; p.speed = 132; p.throttle = 0.68;
    state.score = 250; state.missionDone = 1; state.stats.rings = 1;
    state.world.rings[0].taken = true;
    say('Ring lit! 1 of 3', 99);
  } else if (name === 'rings') {
    p.z = 2050; p.alt = 300; p.heading = -0.16; p.bank = -0.42; p.speed = 148; p.throttle = 0.78;
    state.score = 500; state.missionDone = 2; state.stats.rings = 2;
    state.world.rings[0].taken = true; state.world.rings[1].taken = true;
    say('Thread the glowing rings', 99);
  } else if (name === 'delivery') {
    state.missionIndex = 1; state.missionDone = 1;
    state.score = 1350; state.stats.rings = 3; state.stats.delivered = 1;
    state.world.rings.forEach((r, i) => { r.taken = i < 3; });
    state.world.villages[0].lit = true;
    p.x = 1150; p.z = 6100; p.alt = 128; p.heading = 0.3; p.bank = 0.4; p.speed = 104;
    state.drops.push({ x: 1420, z: 6620, alt: 74, vx: 0, vz: 0 });
    say('Village lit! 1 of 2', 99);
  } else if (name === 'landing') {
    state.missionIndex = 2;
    state.score = 1950; state.stats.rings = 3; state.stats.delivered = 2;
    state.world.rings.forEach((r, i) => { r.taken = i < 3; });
    state.world.villages[0].lit = true; state.world.villages[1].lit = true;
    p.x = -40; p.z = 7880; p.alt = 96; p.heading = 0.03; p.bank = 0.1;
    p.speed = 86; p.throttle = 0.3; p.pitch = -0.1;
    say('Bring her home — slow, low, gentle', 99);
  }
  state.time = 12.4;
  state.timeLeft = 168;
}

if (shotMode) stageShot(shotMode);

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    accumulator += elapsed;
    const step = 1 / 60;
    while (accumulator >= step) {
      update(step);
      accumulator -= step;
    }
  } else {
    state.time += elapsed * 0.35;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
