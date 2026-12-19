// Lit instruments: altitude, speed and heading readouts, compass strip, artificial
// horizon, throttle and fuel gauges, mission banner and the target direction arrow.
import { CFG, MISSIONS } from './config.js';
import { headingDeg, bearingTo } from './aircraft.js';

const P = CFG.palette;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = P.panel;
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

function gauge(ctx, x, y, w, label, frac, color) {
  ctx.fillStyle = 'rgba(255,246,232,0.85)';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,246,232,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(6, w * Math.max(0, Math.min(1, frac))), 10, 5); ctx.fill();
}

function compass(ctx, plane) {
  const cx = CFG.view.w / 2, y = 34, w = 430;
  panel(ctx, cx - w / 2, 12, w, 44);
  const deg = headingDeg(plane);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - w / 2 + 8, 14, w - 16, 40); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((deg + d) % 360 + 360) % 360;
    const x = cx + d * 3.4;
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW', 360: 'N' };
    const label = names[heading] || String(heading).padStart(3, '0');
    ctx.fillStyle = d === 0 ? '#ffd166' : 'rgba(255,246,232,0.8)';
    ctx.font = d === 0 ? '700 19px Georgia, serif' : '600 13px Georgia, serif';
    ctx.fillText(label, x, y + 6);
    ctx.fillRect(x - 1, y + 12, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(cx - 8, 58); ctx.lineTo(cx + 8, 58); ctx.lineTo(cx, 68);
  ctx.closePath(); ctx.fill();
}

function horizonBall(ctx, plane, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.bank);
  ctx.translate(0, plane.pitch * r * 1.1);
  ctx.fillStyle = '#7a4a8a';
  ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.strokeStyle = '#fff0c0';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.62, y); ctx.lineTo(x - r * 0.2, y);
  ctx.lineTo(x, y + r * 0.14); ctx.lineTo(x + r * 0.2, y); ctx.lineTo(x + r * 0.62, y);
  ctx.stroke();
}

export function drawHud(ctx, state) {
  const { plane, missionIndex, missionDone, score, timeLeft, message, target } = state;
  compass(ctx, plane);

  // Left instrument stack: speed, altitude, heading in big lit numerals.
  panel(ctx, 22, 96, 208, 196);
  ctx.textAlign = 'left';
  const rows = [
    ['SPEED', `${Math.round(plane.speed)} kt`, plane.speed < CFG.plane.stallSpeed + 8 ? '#ff8a7a' : '#fff0c0'],
    ['ALTITUDE', `${Math.round(plane.alt * 4)} ft`, '#fff0c0'],
    ['HEADING', `${String(headingDeg(plane)).padStart(3, '0')}°`, '#fff0c0'],
  ];
  rows.forEach(([label, value, color], i) => {
    const y = 132 + i * 56;
    ctx.fillStyle = 'rgba(255,205,170,0.85)';
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText(label, 42, y);
    ctx.fillStyle = color;
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText(value, 42, y + 36);
  });
  horizonBall(ctx, plane, 126, 356, 52);

  // Right stack: throttle, fuel, hull and the lanterns still aboard.
  panel(ctx, CFG.view.w - 230, 96, 208, 196);
  gauge(ctx, CFG.view.w - 208, 128, 164, 'THROTTLE', plane.throttle, '#ffb37a');
  gauge(ctx, CFG.view.w - 208, 172, 164, 'FUEL', plane.fuel / 100,
    plane.fuel < 22 ? '#ff8a7a' : '#ffd166');
  gauge(ctx, CFG.view.w - 208, 216, 164, 'HULL', plane.hull / 100,
    plane.hull < 35 ? '#ff8a7a' : '#8ad8a8');
  ctx.fillStyle = 'rgba(255,246,232,0.9)';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`LANTERNS ABOARD  ${plane.lanterns}`, CFG.view.w - 208, 262);

  // Mission banner across the top-left under the compass.
  const mission = MISSIONS[missionIndex];
  if (mission) {
    panel(ctx, 22, 22, 392, 62);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(`${missionIndex + 1}. ${mission.title}  ${missionDone}/${mission.goal}`, 40, 50);
    ctx.fillStyle = 'rgba(255,246,232,0.88)';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(mission.brief, 40, 72);
  }

  // Score and the dusk clock: the sortie ends when the light goes.
  panel(ctx, CFG.view.w - 262, 22, 240, 62);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`SCORE ${score}`, CFG.view.w - 42, 52);
  ctx.fillStyle = timeLeft < 30 ? '#ff8a7a' : 'rgba(255,246,232,0.9)';
  ctx.font = '700 16px Georgia, serif';
  const mm = Math.floor(timeLeft / 60), ss = String(Math.floor(timeLeft % 60)).padStart(2, '0');
  ctx.fillText(`DUSK IN ${mm}:${ss}`, CFG.view.w - 42, 74);
  ctx.textAlign = 'left';

  // Direction arrow to the current objective, pinned under the compass.
  if (target) {
    const diff = bearingTo(plane, target.x, target.z);
    const dist = Math.round(Math.hypot(target.x - plane.x, target.z - plane.z) / 10) * 10;
    const ax = CFG.view.w / 2, ay = 104;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(diff);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(10, 10); ctx.lineTo(0, 4); ctx.lineTo(-10, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,240,192,0.95)';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${dist} m`, ax, ay + 34);
    ctx.textAlign = 'left';
  }

  if (plane.stalled) {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = '700 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('STALL — nose down, add throttle', CFG.view.w / 2, 176);
    ctx.textAlign = 'left';
  }
  if (message && message.until > state.time) {
    ctx.fillStyle = 'rgba(24,14,44,0.66)';
    const w = ctx.measureText(message.text).width;
    void w;
    ctx.font = '700 27px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff0c0';
    ctx.fillText(message.text, CFG.view.w / 2, 214);
    ctx.textAlign = 'left';
  }
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(20,10,38,0.42)';
  ctx.fillRect(0, 0, CFG.view.w, CFG.view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillText('LENTERA SELAT', CFG.view.w / 2, 168);
  ctx.fillStyle = '#fff6e8';
  ctx.font = 'italic 27px Georgia, serif';
  ctx.fillText('Lantern courier of the strait — light the islands before dark', CFG.view.w / 2, 214);

  panel(ctx, CFG.view.w / 2 - 360, 252, 720, 252);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,232,0.95)';
  const lines = [
    'Thread 3 sky-rings, drop lanterns over 2 villages,',
    'then land on the home runway — all before dusk.',
    '',
    '← →  bank and turn        ↑ ↓  climb and descend',
    'W / S  throttle            SPACE  drop a lantern',
    'Mouse or touch steers too.  P pauses, M mutes.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CFG.view.w / 2, 306 + i * 34));

  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = '700 31px Georgia, serif';
  ctx.fillText('Press ENTER or tap to take off', CFG.view.w / 2, 586);
  if (state.best > 0) {
    ctx.fillStyle = 'rgba(255,246,232,0.85)';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`Best sortie this session: ${state.best}`, CFG.view.w / 2, 626);
  }
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(20,10,38,0.55)';
  ctx.fillRect(0, 0, CFG.view.w, CFG.view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#ffd166' : '#ff9a8a';
  ctx.font = '700 68px Georgia, serif';
  ctx.fillText(state.won ? 'THE STRAIT IS LIT' : 'THE LIGHT WENT OUT', CFG.view.w / 2, 220);
  ctx.fillStyle = '#fff6e8';
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText(state.endLine, CFG.view.w / 2, 272);
  panel(ctx, CFG.view.w / 2 - 260, 316, 520, 168);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,232,0.95)';
  ctx.fillText(`Final score   ${state.score}`, CFG.view.w / 2, 372);
  ctx.fillText(`Rings threaded   ${state.stats.rings}      Villages lit   ${state.stats.delivered}`, CFG.view.w / 2, 414);
  ctx.fillText(`Best this session   ${state.best}`, CFG.view.w / 2, 456);
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = '700 29px Georgia, serif';
  ctx.fillText('Press ENTER or tap to fly again', CFG.view.w / 2, 566);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,10,38,0.5)';
  ctx.fillRect(0, 0, CFG.view.w, CFG.view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff0c0';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('PAUSED', CFG.view.w / 2, 340);
  ctx.font = '21px Georgia, serif';
  ctx.fillText('Press P to keep flying', CFG.view.w / 2, 388);
  ctx.textAlign = 'left';
}
