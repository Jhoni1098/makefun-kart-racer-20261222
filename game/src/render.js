// render.js — draws the Cloverdale Circuit from above: mown grass, pond, dirt
// shortcut, kerbed tarmac, grandstand, trees, item boxes, hazards and the
// eight karts with drivers, drift smoke and boost flames. Flat colours and
// chunky shapes so the race reads at a glance, even shrunk to a thumbnail.

import { pointAt, SHORTCUT } from './track.js';

const FLAG_COLORS = ['#e63b2e', '#ffd23f', '#1d9bf0', '#22b573', '#ff8a00'];

function trackPath(ctx, track, lateral = 0) {
  ctx.beginPath();
  track.samples.forEach((c, i) => {
    const x = c.x + c.nx * lateral, y = c.y + c.ny * lateral;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawGround(ctx, cam, view) {
  ctx.fillStyle = '#55ad46';
  ctx.fillRect(cam.x - 40, cam.y - 40, view.w + 80, view.h + 80);
  // Mowing stripes, clipped to what the camera can see.
  ctx.fillStyle = '#5cb84f';
  const band = 240;
  const startBand = Math.floor((cam.x - 40) / band);
  for (let i = startBand; i * band < cam.x + view.w + 40; i++) {
    if (i % 2 === 0) ctx.fillRect(i * band, cam.y - 40, band, view.h + 80);
  }
  // The pond in the infield, with a sandy shore and lily pads.
  ctx.save();
  ctx.translate(1240, 1010);
  ctx.fillStyle = '#e8d29a';
  ctx.beginPath(); ctx.ellipse(0, 0, 352, 232, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2fa8d8';
  ctx.beginPath(); ctx.ellipse(0, 0, 330, 210, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#57c3e8';
  ctx.beginPath(); ctx.ellipse(-70, -46, 190, 96, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3e9e4f';
  for (const [x, y, r] of [[-170, 60, 30], [120, -70, 24], [210, 66, 34], [-30, 110, 20], [60, 20, 16]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0.4, Math.PI * 1.75); ctx.lineTo(x, y); ctx.fill();
  }
  ctx.fillStyle = '#ff9ecb';
  for (const [x, y] of [[-160, 48], [206, 54], [118, -80]]) {
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawShortcut(ctx) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#a87c4c'; ctx.lineWidth = SHORTCUT.width + 16;
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by); ctx.stroke();
  ctx.strokeStyle = '#c69a63'; ctx.lineWidth = SHORTCUT.width;
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,82,44,.5)'; ctx.lineWidth = 7; ctx.setLineDash([26, 30]);
  for (const off of [-22, 22]) {
    ctx.beginPath();
    ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay + off); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by + off);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Cones guarding both mouths of the cut.
  for (const [x, y] of [[1506, 606], [1440, 712], [1046, 512], [976, 612]]) drawCone(ctx, x, y);
}

function drawCone(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 8, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff6b1a';
  ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + 12, y + 9); ctx.lineTo(x - 12, y + 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 7, y - 3, 14, 5);
  ctx.fillStyle = '#e6530f'; ctx.fillRect(x - 14, y + 8, 28, 5);
}

function drawRoad(ctx, track) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Kerbs: white base, red dashes over it.
  trackPath(ctx, track);
  ctx.strokeStyle = '#f2ede0'; ctx.lineWidth = track.width + 24; ctx.stroke();
  trackPath(ctx, track);
  ctx.strokeStyle = '#d93a2b'; ctx.lineWidth = track.width + 24;
  ctx.setLineDash([52, 52]); ctx.stroke(); ctx.setLineDash([]);
  // Tarmac with a lighter racing groove.
  trackPath(ctx, track);
  ctx.strokeStyle = '#454b57'; ctx.lineWidth = track.width; ctx.stroke();
  trackPath(ctx, track);
  ctx.strokeStyle = '#4e5563'; ctx.lineWidth = track.width - 46; ctx.stroke();
  // Edge lines and a dashed centre line.
  for (const side of [-1, 1]) {
    trackPath(ctx, track, side * (track.width / 2 - 8));
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.stroke();
  }
  trackPath(ctx, track);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5;
  ctx.setLineDash([34, 44]); ctx.stroke(); ctx.setLineDash([]);
}

function drawStartLine(ctx, track) {
  const p = pointAt(track, 0, 0);
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const half = track.width / 2, cell = (track.width) / 10;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 10; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#1c1c22' : '#ffffff';
      ctx.fillRect(-cell * 0.55 + row * cell * 0.55, -half + col * cell, cell * 0.55, cell);
    }
  }
  ctx.restore();
  // Grid slots behind the line.
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    const slot = pointAt(track, -70 - row * 86 - col * 20, col === 0 ? -46 : 46);
    ctx.save(); ctx.translate(slot.x, slot.y); ctx.rotate(slot.angle);
    ctx.strokeRect(-30, -24, 60, 48);
    ctx.restore();
  }
  // Start arch with the circuit banner.
  const a = pointAt(track, 26, -track.width / 2 - 34);
  const b = pointAt(track, 26, track.width / 2 + 34);
  ctx.strokeStyle = '#2743c7'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  for (const end of [a, b]) {
    ctx.fillStyle = '#1d2f8f';
    ctx.beginPath(); ctx.arc(end.x, end.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(end.x, end.y, 8, 0, Math.PI * 2); ctx.fill();
  }
  const mid = pointAt(track, 26, 0);
  ctx.save(); ctx.translate(mid.x, mid.y); ctx.rotate(mid.angle + Math.PI / 2);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.roundRect(-118, -21, 236, 42, 10); ctx.fill();
  ctx.fillStyle = '#20306e';
  ctx.font = '900 27px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CLOVERDALE GP', 0, 2);
  ctx.restore();
}

function drawGrandstand(ctx) {
  const x = 880, y = 1728, w = 560, h = 118;
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.roundRect(x + 8, y + 12, w, h, 14); ctx.fill();
  ctx.fillStyle = '#dfe6f2';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  // Crowd: rows of coloured dots.
  const crowd = ['#e63b2e', '#ffd23f', '#1d9bf0', '#ff8a00', '#7b2ff7', '#22b573', '#f24e7e', '#ffffff'];
  let seed = 99;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 44; i++) {
      ctx.fillStyle = crowd[Math.floor(rand() * crowd.length)];
      ctx.beginPath();
      ctx.arc(x + 22 + i * 12 + (row % 2) * 6, y + 34 + row * 17, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#2743c7';
  ctx.beginPath(); ctx.roundRect(x - 6, y - 30, w + 12, 40, 12); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ TURBO TUMBLE GRAND PRIX ★', x + w / 2, y - 9);
}

function drawScenery(ctx, scenery, cam, view) {
  const inView = (x, y, m) => x > cam.x - m && x < cam.x + view.w + m && y > cam.y - m && y < cam.y + view.h + m;
  for (const t of scenery.tyres) {
    if (!inView(t.x, t.y, 60)) continue;
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(t.x + 3, t.y + 6, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
    for (const [dx, dy, c] of [[-11, 4, '#23232b'], [11, 4, '#f2ede0'], [0, -9, '#d93a2b']]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(t.x + dx, t.y + dy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a3a44';
      ctx.beginPath(); ctx.arc(t.x + dx, t.y + dy, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const f of scenery.flags) {
    if (!inView(f.x, f.y, 60)) continue;
    ctx.strokeStyle = '#e8e3d8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(f.x, f.y + 16); ctx.lineTo(f.x, f.y - 26); ctx.stroke();
    ctx.fillStyle = FLAG_COLORS[f.hue];
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 26); ctx.lineTo(f.x + 30, f.y - 17); ctx.lineTo(f.x, f.y - 8);
    ctx.closePath(); ctx.fill();
  }
  const sorted = [...scenery.trees].sort((a, b) => a.y - b.y);
  for (const t of sorted) {
    if (!inView(t.x, t.y, 110)) continue;
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    ctx.beginPath(); ctx.ellipse(t.x + t.r * 0.35, t.y + t.r * 0.55, t.r * 0.95, t.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(t.x - 5, t.y + t.r * 0.3, 10, t.r * 0.5);
    const greens = t.tone > 0.86 ? ['#e8873a', '#f2a541', '#ffc46b'] : ['#2e7d32', '#3e9e4f', '#5cb84f'];
    ctx.fillStyle = greens[0];
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = greens[1];
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.32, t.y - t.r * 0.3, t.r * 0.68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = greens[2];
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.42, t.y - t.r * 0.48, t.r * 0.4, 0, Math.PI * 2); ctx.fill();
    if (t.tone > 0.5 && t.tone <= 0.86) {
      ctx.fillStyle = '#e63b2e';
      for (const [dx, dy] of [[-0.4, 0.1], [0.35, -0.3], [0.1, 0.45], [-0.15, -0.55]]) {
        ctx.beginPath(); ctx.arc(t.x + dx * t.r, t.y + dy * t.r, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

export function drawItemBoxes(ctx, boxes, time) {
  for (const box of boxes) {
    if (box.taken > 0) continue;
    const bob = Math.sin(time * 3 + box.x * 0.01) * 4;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(0, 20 - bob, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(time * 2.2 + box.y * 0.01) * 0.22);
    const pulse = 1 + Math.sin(time * 5 + box.x) * 0.06;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#37c8e0';
    ctx.beginPath(); ctx.roundRect(-21, -21, 42, 42, 9); ctx.fill();
    ctx.fillStyle = '#7b2ff7';
    ctx.beginPath(); ctx.roundRect(-21, 4, 42, 17, 8); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(-21, -21, 42, 42, 9); ctx.stroke();
    // White star: readable as "pick me up" from across the track.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6.5 : 14, a = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawHazards(ctx, hazards, time) {
  for (const h of hazards) {
    if (h.kind === 'peel') {
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(Math.sin(h.x) * 2);
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.beginPath(); ctx.ellipse(2, 7, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      for (const a of [-0.7, 0, 0.7]) {
        ctx.save(); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, -12, 7, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#e0a800';
      ctx.beginPath(); ctx.arc(0, 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.angle);
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      ctx.beginPath(); ctx.ellipse(0, 14, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(time * 14);
      ctx.fillStyle = '#b06ee8';
      for (let i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate(i * Math.PI / 4);
        ctx.fillRect(10, -4.5, 10, 9);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5b2ee5';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(3, -3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

// One kart, drawn nose-up in local space then rotated to its heading.
export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(4, 12, 30, 15, kart.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(kart.angle);
  const bounce = Math.min(2.2, kart.speed / 260) * Math.sin(time * 26 + kart.wobble);
  ctx.translate(0, bounce * 0.4);

  if (kart.boost > 0) {
    for (const side of [-10, 10]) {
      const flame = 34 + Math.sin(time * 42 + side) * 12;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(-26, side - 6); ctx.lineTo(-26 - flame, side); ctx.lineTo(-26, side + 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(-26, side - 3.5); ctx.lineTo(-26 - flame * 0.62, side); ctx.lineTo(-26, side + 3.5);
      ctx.closePath(); ctx.fill();
    }
  }

  // Wheels; the fronts visibly turn with the steering.
  const wheel = (x, y, turn) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 5); ctx.fill();
    ctx.fillStyle = '#cfd6e4';
    ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  wheel(19, -21, kart.steerVis * 0.45);
  wheel(19, 21, kart.steerVis * 0.45);
  wheel(-19, -22, 0);
  wheel(-19, 22, 0);

  // Body: nose cone, side pods, seat and rear wing.
  ctx.fillStyle = kart.body;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.quadraticCurveTo(30, -15, 12, -16);
  ctx.lineTo(-24, -17); ctx.quadraticCurveTo(-32, -16, -32, -8);
  ctx.lineTo(-32, 8); ctx.quadraticCurveTo(-32, 16, -24, 17);
  ctx.lineTo(12, 16); ctx.quadraticCurveTo(30, 15, 34, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.quadraticCurveTo(28, -9, 14, -10);
  ctx.lineTo(6, 0); ctx.lineTo(14, 10); ctx.quadraticCurveTo(28, 9, 34, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.fillRect(-30, -24, 9, 48);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.fillRect(-30, -24, 3, 48);
  // Driver: suit, arms to the wheel, helmet with a stripe.
  ctx.fillStyle = '#2b2b3a';
  ctx.beginPath(); ctx.roundRect(-16, -13, 24, 26, 9); ctx.fill();
  ctx.strokeStyle = kart.body; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -11); ctx.lineTo(11, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, 11); ctx.lineTo(11, 8); ctx.stroke();
  ctx.strokeStyle = '#1c1c22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(13, 0, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-4, 0, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.arc(-4, 0, 12.5, -0.55, 0.55); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#20306e';
  ctx.beginPath(); ctx.roundRect(2, -8, 7, 16, 3); ctx.fill();
  // Number roundel on the nose.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(21, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20306e';
  ctx.font = '900 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.number), 21, 0.5);

  if (kart.shield > 0) {
    ctx.fillStyle = 'rgba(90,220,255,.28)';
    ctx.beginPath(); ctx.arc(0, 0, 42 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(180,245,255,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 42 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(-16, -20, 12, 6, -0.7, 0, Math.PI * 2); ctx.fill();
  }
  if (kart.drift !== 0 && kart.driftCharge > 0.85) {
    ctx.fillStyle = '#37c8e0';
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.fillText('TURBO!', 0, -44);
  }
  ctx.restore();

  // Name plate so rivals read as people, not traffic.
  if (!kart.isPlayer) {
    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(kart.name).width + 16;
    ctx.fillStyle = 'rgba(16,28,20,.62)';
    ctx.beginPath(); ctx.roundRect(kart.x - w / 2, kart.y - 58, w, 21, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(kart.name, kart.x, kart.y - 47);
  }
}

// Particles: drift smoke, pickup sparkles, shield pops, finish confetti.
export function spawnParticles(particles, kind, x, y, color, count) {
  const n = count ?? (kind === 'confetti' ? 90 : kind === 'sparkle' ? 16 : 10);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = kind === 'confetti' ? 60 + Math.random() * 260 : 30 + Math.random() * 130;
    particles.push({
      kind, x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'confetti' ? 190 : 30),
      life: 0, ttl: kind === 'smoke' ? 0.7 : 0.9 + Math.random() * 0.7,
      size: kind === 'smoke' ? 8 + Math.random() * 10 : kind === 'confetti' ? 7 + Math.random() * 8 : 3 + Math.random() * 5,
      color: color || ['#e63b2e', '#ffd23f', '#1d9bf0', '#22b573', '#ff8a00'][i % 5],
      rot: Math.random() * Math.PI,
    });
  }
}

export function drawParticles(ctx, particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life > p.ttl) { particles.splice(i, 1); continue; }
    if (p.kind === 'confetti') { p.vy += 330 * dt; p.rot += dt * 7; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const fade = 1 - p.life / p.ttl;
    if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(240,244,248,${0.34 * fade})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life), 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, fade * 1.6);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = fade;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * fade + 1, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawWorld(ctx, state, cam, view, dt) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam, view);
  drawShortcut(ctx);
  drawRoad(ctx, state.track);
  drawStartLine(ctx, state.track);
  drawGrandstand(ctx);
  drawItemBoxes(ctx, state.boxes, state.time);
  drawHazards(ctx, state.hazards, state.time);
  const order = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of order) drawKart(ctx, kart, state.time);
  drawParticles(ctx, state.particles, dt);
  drawScenery(ctx, state.scenery, cam, view);
  ctx.restore();
  // Soft vignette so the action pops in the middle of the frame.
  const grad = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(8,24,14,.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
}
