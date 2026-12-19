// The strait itself: islands, villages, rock spires, clouds, rings and the home runway.
// Everything is placed by a seeded generator so every sortie crosses the same archipelago.
import { CFG } from './config.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildWorld() {
  const rnd = makeRng(CFG.world.seed);
  const spread = CFG.world.islandSpread;
  const islands = [];
  for (let i = 0; i < CFG.world.islandCount; i++) {
    islands.push({
      x: (rnd() - 0.5) * spread,
      z: rnd() * spread - 2000,
      r: 260 + rnd() * 720,
      peak: 40 + rnd() * 150,
      hue: rnd(),
      palms: 3 + Math.floor(rnd() * 7),
    });
  }
  // Home island sits ahead of the start so the runway is findable on the last mission.
  const home = { x: 0, z: 9200, r: 980, peak: 70, hue: 0.4, palms: 9 };
  islands.push(home);

  const villages = [];
  for (let i = 0; i < CFG.world.villageCount; i++) {
    const isl = islands[Math.floor(rnd() * islands.length)];
    villages.push({
      x: isl.x + (rnd() - 0.5) * isl.r * 0.7,
      z: isl.z + (rnd() - 0.5) * isl.r * 0.7,
      houses: 5 + Math.floor(rnd() * 6),
      lit: false, seed: rnd() * 1000,
    });
  }
  // Two delivery villages are guaranteed on the early lane, left and right of the rings.
  villages[0] = { x: -1500, z: 5200, houses: 9, lit: false, seed: 41 };
  villages[1] = { x: 1700, z: 7000, houses: 11, lit: false, seed: 97 };

  const spires = [];
  for (let i = 0; i < CFG.world.spireCount; i++) {
    spires.push({
      x: (rnd() - 0.5) * spread * 0.8,
      z: 1200 + rnd() * (spread - 3000),
      h: 180 + rnd() * 300, r: 46 + rnd() * 60,
    });
  }

  const clouds = [];
  for (let i = 0; i < CFG.world.cloudCount; i++) {
    clouds.push({
      x: (rnd() - 0.5) * spread, z: rnd() * spread - 1000,
      alt: 300 + rnd() * 420, r: 160 + rnd() * 340,
      storm: rnd() < 0.22, drift: 2 + rnd() * 5,
    });
  }

  // Rings form a gentle S-curve down the strait so the first mission teaches turning.
  const rings = [];
  for (let i = 0; i < 7; i++) {
    rings.push({
      x: Math.sin(i * 0.95) * 900,
      z: 1500 + i * 1150,
      alt: 210 + Math.sin(i * 1.7) * 90,
      taken: false, spin: rnd() * Math.PI,
    });
  }

  const runway = { x: home.x, z: home.z, heading: 0, length: 1500, width: 130 };
  return { islands, home, villages, spires, clouds, rings, runway };
}

export function wrapWorld(world, plane) {
  // Keep scenery around the courier on long sorties by recycling far islands ahead.
  const span = CFG.world.islandSpread;
  for (const isl of world.islands) {
    if (isl === world.home) continue;
    if (isl.z < plane.z - 4000) isl.z += span;
    if (isl.z > plane.z + span - 4000) isl.z -= span;
  }
  for (const c of world.clouds) {
    if (c.z < plane.z - 3000) c.z += span;
    if (c.z > plane.z + span - 3000) c.z -= span;
  }
}
