// Chase-view rendering of the strait at dusk: sky, sea, islands, rings, runway and the
// lantern courier herself, all projected from world coordinates with one simple camera.
import { CFG } from './config.js';

const P = CFG.palette;
const V = CFG.view;

export function project(plane, wx, wz, alt) {
  const dx = wx - plane.x, dz = wz - plane.z;
  const sin = Math.sin(plane.heading), cos = Math.cos(plane.heading);
  const fwd = dx * sin + dz * cos;
  const right = dx * cos - dz * sin;
  if (fwd < 30) return null;
  const scale = V.focal / fwd;
  return {
    x: V.w / 2 + right * scale,
    y: V.horizon + (plane.alt - alt) * scale * 0.92 + plane.pitch * 90,
    scale, fwd,
  };
}

function drawSky(ctx, plane, time) {
  const g = ctx.createLinearGradient(0, 0, 0, V.horizon + 130);
  g.addColorStop(0, P.skyTop); g.addColorStop(0.45, P.skyMid);
  g.addColorStop(0.8, P.skyLow); g.addColorStop(1, '#f7a56b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, V.w, V.horizon + 140);

  // Early stars up high, fading toward the sunset.
  ctx.fillStyle = 'rgba(255,246,232,0.8)';
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173.3 - plane.heading * 260) % V.w + V.w) % V.w;
    const sy = (i * 67.7) % 190;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The sun sits low over the strait, drifting against the heading.
  const sunX = V.w / 2 - Math.sin(plane.heading) * 420;
  const sunY = V.horizon - 46 + plane.pitch * 70;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 300);
  glow.addColorStop(0, 'rgba(255,217,138,0.95)');
  glow.addColorStop(0.25, 'rgba(255,164,96,0.55)');
  glow.addColorStop(1, 'rgba(255,140,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.fillStyle = P.sunCore;
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,106,78,0.85)';
  ctx.fillRect(sunX - 46, sunY + 16, 92, 5);
  ctx.fillRect(sunX - 46, sunY + 30, 92, 7);

  // Far island silhouettes on the horizon line.
  ctx.fillStyle = 'rgba(58,32,84,0.75)';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 311 - plane.heading * 180 - plane.z * 0.004) % (V.w + 420) + V.w + 420) % (V.w + 420) - 210;
    const bh = 26 + ((i * 53) % 44);
    ctx.beginPath();
    ctx.moveTo(bx - 190, V.horizon + 6);
    ctx.quadraticCurveTo(bx - 40, V.horizon - bh, bx + 60, V.horizon - bh * 0.55);
    ctx.quadraticCurveTo(bx + 140, V.horizon - bh * 0.3, bx + 200, V.horizon + 6);
    ctx.closePath(); ctx.fill();
  }
  void time;
}

function drawSea(ctx, plane, time) {
  const g = ctx.createLinearGradient(0, V.horizon, 0, V.h);
  g.addColorStop(0, '#8a5570'); g.addColorStop(0.18, P.seaFar); g.addColorStop(1, P.seaNear);
  ctx.fillStyle = g;
  ctx.fillRect(0, V.horizon, V.w, V.h - V.horizon);

  // Sunset glints: short strokes that stream past as the courier moves.
  ctx.strokeStyle = P.glint;
  ctx.lineCap = 'round';
  for (let i = 0; i < 130; i++) {
    const row = (i * 37) % 100 / 100;
    const y = V.horizon + 8 + row * row * (V.h - V.horizon - 14);
    const speed = 30 + row * 260;
    const x = ((i * 211.7 - plane.x * (0.4 + row) - time * speed * 0.12) % (V.w + 160) + V.w + 160) % (V.w + 160) - 80;
    const len = 8 + row * 54;
    ctx.globalAlpha = 0.10 + row * 0.4;
    ctx.lineWidth = 1 + row * 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawIsland(ctx, plane, isl) {
  const base = project(plane, isl.x, isl.z, 0);
  if (!base || base.fwd > V.far) return;
  const w = isl.r * 2 * base.scale;
  if (w < 6 || base.x < -w || base.x > V.w + w) return;
  const h = Math.max(3, isl.peak * base.scale * 0.9);
  const squash = 0.16 + Math.min(0.2, plane.alt / 2600);

  ctx.fillStyle = 'rgba(232,184,119,0.85)';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, w * 0.5, w * squash * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(63,122,92,0.85)';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y - h * 0.12, w * 0.44, w * squash * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, base.y - h, 0, base.y);
  grad.addColorStop(0, isl.hue > 0.5 ? '#4c8a63' : P.islandLit);
  grad.addColorStop(1, P.islandDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.5, base.y);
  ctx.quadraticCurveTo(base.x - w * 0.22, base.y - h * 0.72, base.x - w * 0.04, base.y - h);
  ctx.quadraticCurveTo(base.x + w * 0.16, base.y - h * 0.62, base.x + w * 0.34, base.y - h * 0.34);
  ctx.quadraticCurveTo(base.x + w * 0.46, base.y - h * 0.14, base.x + w * 0.5, base.y);
  ctx.closePath(); ctx.fill();

  if (base.fwd < 2600) {
    ctx.strokeStyle = 'rgba(18,44,38,0.9)';
    ctx.lineWidth = Math.max(1, base.scale * 3);
    for (let i = 0; i < isl.palms; i++) {
      const px = base.x + Math.sin(i * 2.4 + isl.hue * 9) * w * 0.3;
      const py = base.y - h * (0.25 + ((i * 29) % 10) / 22);
      const ph = Math.max(4, 34 * base.scale);
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + ph * 0.16, py - ph * 0.6, px + ph * 0.3, py - ph);
      ctx.stroke();
      for (let f = 0; f < 5; f++) {
        const a = -0.4 - f * 0.55;
        ctx.beginPath();
        ctx.moveTo(px + ph * 0.3, py - ph);
        ctx.quadraticCurveTo(
          px + ph * 0.3 + Math.cos(a) * ph * 0.5, py - ph + Math.sin(a) * ph * 0.34,
          px + ph * 0.3 + Math.cos(a) * ph * 0.78, py - ph + Math.sin(a) * ph * 0.62);
        ctx.stroke();
      }
    }
  }
}

function drawVillage(ctx, plane, village, time) {
  const base = project(plane, village.x, village.z, 8);
  if (!base || base.fwd > 4200) return;
  const s = base.scale;
  if (s < 0.02) return;
  for (let i = 0; i < village.houses; i++) {
    const hx = base.x + Math.sin(i * 2.7 + village.seed) * 130 * s;
    const hy = base.y + Math.cos(i * 1.9 + village.seed) * 16 * s;
    const hw = Math.max(2, 30 * s), hh = Math.max(2, 22 * s);
    ctx.fillStyle = '#2c1c3e';
    ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
    ctx.fillStyle = '#57304a';
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.62, hy - hh);
    ctx.lineTo(hx, hy - hh * 1.55);
    ctx.lineTo(hx + hw * 0.62, hy - hh);
    ctx.closePath(); ctx.fill();
    const flicker = 0.75 + Math.sin(time * 3 + i * 1.7 + village.seed) * 0.25;
    ctx.fillStyle = village.lit ? `rgba(255,196,107,${flicker})` : 'rgba(255,170,90,0.55)';
    ctx.fillRect(hx - hw * 0.14, hy - hh * 0.62, hw * 0.28, hh * 0.34);
  }
  if (!village.lit && base.fwd < 3000) {
    // A waiting village sends up a thin column of cooking smoke.
    ctx.strokeStyle = 'rgba(255,230,210,0.35)';
    ctx.lineWidth = Math.max(1, 3 * s);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - 30 * s);
    ctx.quadraticCurveTo(base.x + 14 * s, base.y - 90 * s, base.x + 34 * s, base.y - 150 * s);
    ctx.stroke();
  }
}

function drawRunway(ctx, plane, world, time) {
  const r = world.runway;
  const near = project(plane, r.x, r.z - r.length / 2, 6);
  const far = project(plane, r.x, r.z + r.length / 2, 6);
  if (!near || !far) return;
  const nw = r.width * near.scale, fw = r.width * far.scale;
  ctx.fillStyle = '#3d3550';
  ctx.beginPath();
  ctx.moveTo(near.x - nw / 2, near.y); ctx.lineTo(near.x + nw / 2, near.y);
  ctx.lineTo(far.x + fw / 2, far.y); ctx.lineTo(far.x - fw / 2, far.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.95)';
  ctx.lineWidth = Math.max(1, 3 * near.scale);
  ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke();
  // Threshold bars and edge lanterns so the strip reads at a glance.
  ctx.fillStyle = '#fff0c0';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(near.x + i * nw * 0.18 - nw * 0.045, near.y - 3 * near.scale, nw * 0.09, Math.max(1, 16 * near.scale));
  }
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const p = project(plane, r.x, r.z - r.length / 2 + t * r.length, 10);
    if (!p) continue;
    const w = r.width * p.scale;
    const pulse = 0.65 + Math.sin(time * 4 + i) * 0.35;
    ctx.fillStyle = `rgba(255,196,107,${pulse})`;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(p.x + side * w * 0.56, p.y, Math.max(1.6, 5 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRing(ctx, plane, ring, time, isTarget) {
  const c = project(plane, ring.x, ring.z, ring.alt);
  if (!c || c.fwd > V.far) return;
  const radius = CFG.sortie.ringRadius * c.scale;
  if (radius < 3) return;
  const squash = 0.94;
  const glow = ctx.createRadialGradient(c.x, c.y, radius * 0.4, c.x, c.y, radius * 1.7);
  glow.addColorStop(0, 'rgba(255,209,102,0)');
  glow.addColorStop(0.72, isTarget ? 'rgba(255,209,102,0.4)' : 'rgba(255,209,102,0.16)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, radius * 1.7, radius * 1.7 * squash, 0, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = ring.taken ? 'rgba(160,220,190,0.5)' : P.ring;
  ctx.lineWidth = Math.max(2, radius * 0.09);
  ctx.beginPath(); ctx.ellipse(c.x, c.y, radius, radius * squash, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,192,0.9)';
  ctx.lineWidth = Math.max(1, radius * 0.03);
  ctx.beginPath(); ctx.ellipse(c.x, c.y, radius * 0.9, radius * 0.9 * squash, 0, 0, Math.PI * 2); ctx.stroke();

  // Lantern beads strung around the ring, twinkling in sequence.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + ring.spin;
    const bx = c.x + Math.cos(a) * radius;
    const by = c.y + Math.sin(a) * radius * squash;
    const tw = 0.55 + Math.sin(time * 5 + i * 1.3) * 0.45;
    ctx.fillStyle = `rgba(255,220,150,${tw})`;
    ctx.beginPath(); ctx.arc(bx, by, Math.max(1.4, radius * 0.055), 0, Math.PI * 2); ctx.fill();
  }
  if (isTarget && !ring.taken) {
    ctx.fillStyle = 'rgba(255,240,192,0.95)';
    ctx.font = `700 ${Math.max(13, radius * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('▼', c.x, c.y - radius - 12);
  }
}

function drawSpire(ctx, plane, spire) {
  const base = project(plane, spire.x, spire.z, 0);
  const top = project(plane, spire.x, spire.z, spire.h);
  if (!base || !top || base.fwd > V.far) return;
  const w = spire.r * 2 * base.scale;
  if (w < 4) return;
  const grad = ctx.createLinearGradient(base.x - w / 2, 0, base.x + w / 2, 0);
  grad.addColorStop(0, '#241a3e'); grad.addColorStop(0.55, '#5a3d5e'); grad.addColorStop(1, '#2c2048');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.x - w / 2, base.y);
  ctx.lineTo(top.x - w * 0.08, top.y);
  ctx.lineTo(top.x + w * 0.14, top.y + (base.y - top.y) * 0.1);
  ctx.lineTo(base.x + w / 2, base.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,130,0.5)';
  ctx.beginPath();
  ctx.moveTo(top.x - w * 0.08, top.y);
  ctx.lineTo(top.x + w * 0.14, top.y + (base.y - top.y) * 0.1);
  ctx.lineTo(base.x + w * 0.1, base.y);
  ctx.lineTo(base.x - w * 0.05, base.y);
  ctx.closePath(); ctx.fill();
}

function drawCloud(ctx, plane, cloud) {
  const c = project(plane, cloud.x, cloud.z, cloud.alt);
  if (!c || c.fwd > V.far) return;
  const r = cloud.r * c.scale;
  if (r < 8 || c.x < -r * 2 || c.x > V.w + r * 2) return;
  ctx.fillStyle = cloud.storm ? 'rgba(52,40,78,0.88)' : 'rgba(255,205,190,0.72)';
  for (const [ox, oy, orr] of [[-0.7, 0.12, 0.62], [0, -0.16, 0.85], [0.72, 0.1, 0.6], [0.25, 0.22, 0.7]]) {
    ctx.beginPath();
    ctx.ellipse(c.x + ox * r, c.y + oy * r * 0.5, orr * r, orr * r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = cloud.storm ? 'rgba(30,22,52,0.9)' : 'rgba(255,170,150,0.55)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + r * 0.2, r * 1.05, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlane(ctx, plane, time) {
  const cx = V.w / 2 + Math.sin(time * 1.7) * 3;
  const cy = 520 - plane.pitch * 60 + Math.sin(time * 2.3) * 4;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.82);
  const bob = Math.sin(time * 3.1) * 2;
  ctx.translate(0, bob);

  // Lantern glow pooling under the wings.
  const glow = ctx.createRadialGradient(0, 26, 10, 0, 26, 300);
  glow.addColorStop(0, 'rgba(255,196,107,0.4)');
  glow.addColorStop(1, 'rgba(255,196,107,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-320, -160, 640, 380);

  // Main wing, swept and fabric-covered, warm cream against the dusk.
  const wingGrad = ctx.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, '#b8573f'); wingGrad.addColorStop(0.5, '#e88a52'); wingGrad.addColorStop(1, '#b8573f');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-338, 34); ctx.quadraticCurveTo(-180, -6, -52, -14);
  ctx.lineTo(52, -14); ctx.quadraticCurveTo(180, -6, 338, 34);
  ctx.quadraticCurveTo(200, 52, 60, 44); ctx.lineTo(-60, 44);
  ctx.quadraticCurveTo(-200, 52, -338, 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,36,40,0.55)';
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    if (i === 0) continue;
    ctx.beginPath();
    ctx.moveTo(i * 48, -8 + Math.abs(i) * 4);
    ctx.lineTo(i * 50, 42 - Math.abs(i));
    ctx.stroke();
  }
  // Wing roundels: small lantern suns painted on the fabric.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(side * 238, 22, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c94f38';
    ctx.beginPath(); ctx.arc(side * 238, 22, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff0c0';
    ctx.beginPath(); ctx.arc(side * 238, 22, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Fuselage tapering toward the tail the camera sits behind.
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, '#8a3b34'); bodyGrad.addColorStop(0.5, '#d96f4a'); bodyGrad.addColorStop(1, '#8a3b34');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-30, -66);
  ctx.quadraticCurveTo(0, -84, 30, -66);
  ctx.quadraticCurveTo(44, 6, 26, 92);
  ctx.quadraticCurveTo(12, 128, 0, 132);
  ctx.quadraticCurveTo(-12, 128, -26, 92);
  ctx.quadraticCurveTo(-44, 6, -30, -66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.quadraticCurveTo(3, 20, 0, 124); ctx.stroke();

  // Cockpit canopy with the pilot's silhouette and a lit instrument glow ahead of her.
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.ellipse(0, -34, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274b73';
  ctx.beginPath(); ctx.ellipse(0, -40, 24, 24, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-9, -52, 8, 13, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2440';
  ctx.beginPath(); ctx.arc(0, -34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b877';
  ctx.beginPath(); ctx.ellipse(0, -42, 13, 6, 0, Math.PI, Math.PI * 2); ctx.fill();

  // Tail feathers.
  ctx.fillStyle = '#c94f38';
  ctx.beginPath();
  ctx.moveTo(-96, 118); ctx.quadraticCurveTo(0, 96, 96, 118);
  ctx.quadraticCurveTo(60, 136, 0, 132); ctx.quadraticCurveTo(-60, 136, -96, 118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a83e30';
  ctx.beginPath();
  ctx.moveTo(-7, 128); ctx.lineTo(0, 62); ctx.lineTo(7, 128);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 92, 7, 0, Math.PI * 2); ctx.fill();

  // Struts from fuselage to wing.
  ctx.strokeStyle = 'rgba(58,32,48,0.85)';
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 24, 58); ctx.lineTo(side * 150, 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 24, 8); ctx.lineTo(side * 196, 26); ctx.stroke();
  }

  // Lanterns slung under each wing, swaying with the bank.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lx = side * (120 + i * 84);
      const sway = Math.sin(time * 2.2 + i * 1.4 + side) * 5 - plane.bank * 16;
      const ly = 66 + Math.sin(time * 2.8 + i) * 3;
      ctx.strokeStyle = 'rgba(40,24,44,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 40); ctx.lineTo(lx + sway, ly - 14); ctx.stroke();
      const lg = ctx.createRadialGradient(lx + sway, ly, 2, lx + sway, ly, 34);
      lg.addColorStop(0, 'rgba(255,240,192,0.95)');
      lg.addColorStop(0.4, 'rgba(255,196,107,0.75)');
      lg.addColorStop(1, 'rgba(255,150,80,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx + sway, ly, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffdf9e';
      ctx.beginPath(); ctx.ellipse(lx + sway, ly, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,80,40,0.8)';
      ctx.lineWidth = 1.4;
      for (const rib of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.ellipse(lx + sway, ly, Math.max(2, 11 - Math.abs(rib)), 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a3b2e';
      ctx.fillRect(lx + sway - 6, ly - 17, 12, 4);
      ctx.fillRect(lx + sway - 5, ly + 13, 10, 4);
    }
  }

  // Navigation lights at the wingtips.
  for (const [side, color] of [[-1, '#ff5a5a'], [1, '#5aff8a']]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(side * 336, 34, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawScene(ctx, state) {
  const { plane, world, time } = state;
  ctx.save();
  if (plane.shake > 0) {
    ctx.translate((Math.random() - 0.5) * plane.shake * 14, (Math.random() - 0.5) * plane.shake * 10);
  }
  drawSky(ctx, plane, time);
  drawSea(ctx, plane, time);

  const drawables = [];
  for (const isl of world.islands) {
    const p = project(plane, isl.x, isl.z, 0);
    if (p) drawables.push({ fwd: p.fwd, run: () => drawIsland(ctx, plane, isl) });
  }
  for (const spire of world.spires) {
    const p = project(plane, spire.x, spire.z, 0);
    if (p) drawables.push({ fwd: p.fwd, run: () => drawSpire(ctx, plane, spire) });
  }
  drawables.sort((a, b) => b.fwd - a.fwd);
  for (const d of drawables) d.run();

  drawRunway(ctx, plane, world, time);
  for (const village of world.villages) drawVillage(ctx, plane, village, time);

  const target = state.targetRing;
  for (const ring of world.rings) drawRing(ctx, plane, ring, time, ring === target);

  // Falling lanterns with little parachutes of light.
  for (const drop of state.drops) {
    const p = project(plane, drop.x, drop.z, drop.alt);
    if (!p) continue;
    const r = Math.max(3, 16 * p.scale);
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 2.6);
    g.addColorStop(0, 'rgba(255,240,192,0.95)');
    g.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.7, r, 0, 0, Math.PI * 2); ctx.fill();
  }

  const clouds = [...world.clouds]
    .map((c) => ({ c, p: project(plane, c.x, c.z, c.alt) }))
    .filter((e) => e.p)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const e of clouds) drawCloud(ctx, plane, e.c);

  // Spark particles from rings, deliveries and scrapes.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (state.showPlane) drawPlane(ctx, plane, time);
  ctx.restore();
}
