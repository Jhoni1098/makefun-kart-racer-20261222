// hud.js — everything over the race: position, lap counter, item slot, live
// standings, minimap, countdown, title and results screens.

import { ITEMS } from './items.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export function formatTime(seconds) {
  if (!isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(13,30,20,.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}

function drawMinimap(ctx, state) {
  const x = 1032, y = 486, w = 224, h = 204;
  panel(ctx, x, y, w, h, 18);
  const sx = v => x + 14 + (v / 2600) * (w - 28);
  const sy = v => y + 12 + (v / 1900) * (h - 24);
  ctx.beginPath();
  state.track.samples.forEach((c, i) => {
    if (i === 0) ctx.moveTo(sx(c.x), sy(c.y)); else ctx.lineTo(sx(c.x), sy(c.y));
  });
  ctx.closePath();
  ctx.strokeStyle = '#f2ede0'; ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#454b57'; ctx.lineWidth = 7; ctx.stroke();
  // Start tick on the minimap.
  const s0 = state.track.samples[0];
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(sx(s0.x) - 3, sy(s0.y) - 8, 6, 16);
  for (const kart of state.karts) {
    ctx.fillStyle = kart.body;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = kart.isPlayer ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 7.5 : 5.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('CLOVERDALE', x + 16, y + 20);
}

function drawStandings(ctx, state) {
  const x = 24, y = 174, w = 176;
  panel(ctx, x, y, w, 34 + state.standings.length * 27, 14);
  ctx.font = `900 15px ${FONT}`;
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('STANDINGS', x + 14, y + 19);
  state.standings.forEach((kart, i) => {
    const ry = y + 46 + i * 27;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,.25)';
      ctx.beginPath(); ctx.roundRect(x + 6, ry - 12, w - 12, 24, 8); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(x + 22, ry, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `${kart.isPlayer ? '900' : '700'} 15px ${FONT}`;
    ctx.fillText(`${i + 1}. ${kart.name}`, x + 38, ry);
    if (kart.finished) {
      ctx.fillStyle = '#7dff9a';
      ctx.font = `900 13px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('FIN', x + w - 12, ry);
      ctx.textAlign = 'left';
    }
  });
}

function drawItemSlot(ctx, state) {
  const player = state.karts[0];
  const x = 24, y = 24, size = 112;
  panel(ctx, x, y, size, size + 30, 18);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = `900 14px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('ITEM · E', x + size / 2, y + size + 15);
  const cx = x + size / 2, cy = y + size / 2;
  if (player.roulette > 0) {
    const kinds = Object.values(ITEMS);
    const item = kinds[Math.floor(state.time * 14) % kinds.length];
    ctx.fillStyle = item.color;
    ctx.font = `900 54px ${FONT}`;
    ctx.fillText(item.icon, cx, cy);
  } else if (player.item) {
    const item = ITEMS[player.item];
    const pulse = 1 + Math.sin(state.time * 6) * 0.07;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(pulse, pulse);
    ctx.fillStyle = item.color;
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 44px ${FONT}`;
    ctx.fillText(item.icon, 0, 2);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${item.name.length > 12 ? 12.5 : 15}px ${FONT}`;
    ctx.fillText(item.name, cx, y + size - 12);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText('?', cx, cy);
  }
}

export function drawHud(ctx, state) {
  const player = state.karts[0];
  drawItemSlot(ctx, state);
  drawStandings(ctx, state);
  drawMinimap(ctx, state);

  // Position + lap, top right — the two numbers a kart racer lives by.
  panel(ctx, 976, 24, 280, 118, 18);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillStyle = player.position === 1 ? '#ffd23f' : '#ffffff';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(ORDINAL[player.position - 1], 1232, 66);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.font = `900 27px ${FONT}`;
  ctx.fillText(`LAP ${Math.min(player.lap, state.totalLaps)}/${state.totalLaps}`, 1232, 116);

  // Race clock + best lap, top centre.
  panel(ctx, 520, 24, 240, 66, 16);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(formatTime(state.raceTime), 640, 48);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText(`BEST LAP ${formatTime(state.bestLap)}`, 640, 74);

  // Speed, bottom left.
  const kmh = Math.round(player.speed * 0.32);
  panel(ctx, 24, 612, 196, 84, 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText(String(kmh), 44, 648);
  const kmhWidth = ctx.measureText(String(kmh)).width;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.fillText('km/h', 52 + kmhWidth, 660);
  ctx.fillStyle = player.boost > 0 ? '#ff7a1a' : 'rgba(255,255,255,.25)';
  ctx.beginPath(); ctx.roundRect(44, 676, 156 * Math.min(1, kmh / 220), 9, 5); ctx.fill();

  if (state.message && state.time < state.messageUntil) {
    const scale = 1 + Math.min(0.35, Math.max(0, (state.messageUntil - state.time - 1.6)) * 0.8);
    ctx.save();
    ctx.translate(640, 196); ctx.scale(scale, scale);
    ctx.font = `900 58px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(16,40,24,.85)';
    ctx.strokeText(state.message, 0, 0);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(state.message, 0, 0);
    ctx.restore();
  }
  if (state.wrongWay) {
    ctx.font = `900 40px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(90,10,10,.85)';
    ctx.strokeText('WRONG WAY!', 640, 268);
    ctx.fillStyle = '#ff5a4e';
    ctx.fillText('WRONG WAY!', 640, 268);
  }
}

export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Start lights.
  panel(ctx, 552, 96, 176, 64, 32);
  for (let i = 0; i < 3; i++) {
    const lit = state.countdown <= 3 - i;
    ctx.fillStyle = lit ? '#e63b2e' : 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.arc(596 + i * 44, 128, 17, 0, Math.PI * 2); ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.arc(590 + i * 44, 121, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (n >= 1 && n <= 3) {
    const frac = state.countdown - Math.floor(state.countdown);
    const scale = 1 + (1 - frac) * 0.25;
    ctx.save(); ctx.translate(640, 262); ctx.scale(scale, scale);
    ctx.font = `900 132px ${FONT}`;
    ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(16,40,24,.9)';
    ctx.strokeText(String(n), 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(n), 0, 0);
    ctx.restore();
  }
  ctx.font = `900 30px ${FONT}`;
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(16,40,24,.85)';
  const hint = 'Hold ↑ / W to rev — release on GO for a rocket start!';
  ctx.strokeText(hint, 640, 646);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(hint, 640, 646);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,32,18,.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 104px ${FONT}`;
  ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(16,40,24,.92)';
  ctx.strokeText('TURBO TUMBLE GP', 640, 168);
  const grad = ctx.createLinearGradient(0, 110, 0, 230);
  grad.addColorStop(0, '#ffe45e'); grad.addColorStop(0.55, '#ff8a00'); grad.addColorStop(1, '#e63b2e');
  ctx.fillStyle = grad;
  ctx.fillText('TURBO TUMBLE GP', 640, 168);
  ctx.font = `900 34px ${FONT}`;
  ctx.lineWidth = 8;
  ctx.strokeText('8 karts · 4 laps · one very silly shortcut', 640, 248);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('8 karts · 4 laps · one very silly shortcut', 640, 248);

  panel(ctx, 330, 300, 620, 252, 22);
  ctx.font = `700 25px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const lines = [
    '↑ / W  accelerate        ↓ / S  brake & reverse',
    '← → / A D  steer        SHIFT  drift (charge a mini-turbo!)',
    'E or CLICK  use item        hold mouse  steer toward pointer',
    'Grab the star boxes: boost, shield, peel, seeker sprocket.',
    'Cut the hairpin on the dirt if you dare. Grass is slow!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 342 + i * 42));

  const pulse = 1 + Math.sin(state.time * 4.5) * 0.045;
  ctx.save(); ctx.translate(640, 624); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath(); ctx.roundRect(-215, -38, 430, 76, 38); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-215, -38, 430, 76, 38); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText('▶  START RACE', 0, 2);
  ctx.restore();
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(10,32,18,.52)';
  ctx.fillRect(0, 0, 1280, 720);
  const player = state.karts[0];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 82px ${FONT}`;
  ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(16,40,24,.92)';
  const headline = player.position === 1 ? '★ YOU WIN! ★' : `FINISHED ${ORDINAL[player.position - 1].toUpperCase()}`;
  ctx.strokeText(headline, 640, 104);
  ctx.fillStyle = player.position === 1 ? '#ffd23f' : '#ffffff';
  ctx.fillText(headline, 640, 104);

  panel(ctx, 390, 168, 500, 66 + state.standings.length * 42, 22);
  ctx.font = `900 26px ${FONT}`;
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('FINAL STANDINGS', 640, 202);
  state.standings.forEach((kart, i) => {
    const ry = 248 + i * 42;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,.28)';
      ctx.beginPath(); ctx.roundRect(414, ry - 19, 452, 38, 12); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(452, ry, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `${kart.isPlayer ? '900' : '700'} 25px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${ORDINAL[i]}   ${kart.name}`, 482, ry);
    ctx.textAlign = 'right';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(kart.finished ? formatTime(kart.finishTime) : 'racing…', 846, ry);
    ctx.textAlign = 'center';
  });
  ctx.font = `900 27px ${FONT}`;
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(16,40,24,.85)';
  const again = 'Press ENTER or click to race again';
  ctx.strokeText(again, 640, 652);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(again, 640, 652);
}
