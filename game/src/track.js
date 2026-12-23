// track.js — the Cloverdale Circuit: a closed spline, its samples, the dirt
// shortcut, item-box rows, grid slots and the scenery planted around it.

export const TRACK_WIDTH = 196;

// Control points of the loop, clockwise from the start straight (bottom).
const CONTROL = [
  [1300, 1560], [1820, 1500], [2180, 1240], [2260, 880], [2050, 560],
  [1660, 470], [1420, 700], [1120, 640], [900, 380], [560, 330],
  [330, 560], [380, 940], [640, 1120], [560, 1380], [760, 1560],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the spline densely; every sample knows its arc length, tangent and
// normal so karts, AI and the minimap all share one idea of "along the track".
export function buildTrack() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < 40; j++) pts.push(catmullRom(p0, p1, p2, p3, j / 40));
  }
  const samples = [];
  let length = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    length += Math.hypot(x - px, y - py);
    const [nx, ny] = pts[(i + 1) % pts.length];
    const dx = nx - px, dy = ny - py, m = Math.hypot(dx, dy) || 1;
    samples.push({ x, y, s: length, tx: dx / m, ty: dy / m, nx: -dy / m, ny: dx / m });
  }
  return { samples, length, width: TRACK_WIDTH };
}

export function pointAt(track, s, lateral = 0) {
  const L = track.length;
  const wrapped = ((s % L) + L) % L;
  const sm = track.samples;
  let lo = 0, hi = sm.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (sm[mid].s < wrapped) lo = mid + 1; else hi = mid; }
  const a = sm[(lo - 1 + sm.length) % sm.length], b = sm[lo];
  const span = (b.s - a.s + L) % L || 1;
  const t = (((wrapped - a.s) % L) + L) % L / span;
  return {
    x: a.x + (b.x - a.x) * t + b.nx * lateral,
    y: a.y + (b.y - a.y) * t + b.ny * lateral,
    tx: b.tx, ty: b.ty, nx: b.nx, ny: b.ny, angle: Math.atan2(b.ty, b.tx),
  };
}

// Nearest sample near a hint index (karts only ever move a little per frame).
export function nearestSample(track, x, y, hint) {
  const sm = track.samples, n = sm.length;
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = ((hint + k) % n + n) % n;
    const d = (sm[i].x - x) ** 2 + (sm[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  const c = sm[best];
  const lateral = (x - c.x) * c.nx + (y - c.y) * c.ny;
  return { index: best, s: c.s, lateral, dist: Math.sqrt(bestD) };
}

// The dirt shortcut: a chord that cuts the top hairpin. Quicker than grass,
// slower than tarmac, and guarded by two cones — find it by trying.
export const SHORTCUT = { ax: 1470, ay: 655, bx: 1010, by: 560, width: 92 };

export function distToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

// Surface under a point: 'road' | 'dirt' | 'grass' | 'water'.
export function surfaceAt(track, x, y, near) {
  if (Math.abs(near.lateral) <= track.width / 2 && near.dist < track.width) return 'road';
  if (distToSegment(x, y, SHORTCUT.ax, SHORTCUT.ay, SHORTCUT.bx, SHORTCUT.by) < SHORTCUT.width / 2) return 'dirt';
  if (Math.hypot((x - 1240) / 330, (y - 1010) / 210) < 1) return 'water';
  return 'grass';
}

// Item boxes in rows of four across the road, at fixed fractions of a lap.
export function itemBoxRows(track) {
  const rows = [];
  for (const frac of [0.10, 0.30, 0.52, 0.72, 0.90]) {
    for (const lat of [-66, -22, 22, 66]) {
      const p = pointAt(track, track.length * frac, lat);
      rows.push({ x: p.x, y: p.y, taken: 0 });
    }
  }
  return rows;
}

// Eight grid slots in two staggered columns behind the start line (s = 0
// sits on the bottom straight, so slots run backwards along it).
export function gridSlots(track) {
  const slots = [];
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    const s = -70 - row * 86 - col * 20;
    const p = pointAt(track, s, col === 0 ? -46 : 46);
    slots.push({ x: p.x, y: p.y, angle: p.angle, s });
  }
  return slots;
}

// Deterministic scenery: trees, tyre stacks and flags kept off the tarmac.
export function plantScenery(track) {
  let seed = 1234567;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const trees = [], tyres = [], flags = [];
  for (let i = 0; i < 260; i++) {
    const x = 60 + rand() * 2480, y = 60 + rand() * 1780;
    const near = nearestSample(track, x, y, Math.floor(rand() * track.samples.length));
    // brute-force check a coarse stride so no tree lands on the road
    let minD = Infinity;
    for (let j = 0; j < track.samples.length; j += 3) {
      const c = track.samples[j];
      minD = Math.min(minD, Math.hypot(c.x - x, c.y - y));
    }
    if (minD < track.width / 2 + 72) continue;
    if (Math.hypot((x - 1240) / 360, (y - 1010) / 240) < 1) continue;
    if (distToSegment(x, y, SHORTCUT.ax, SHORTCUT.ay, SHORTCUT.bx, SHORTCUT.by) < 90) continue;
    if (x > 840 && x < 1480 && y > 1660) continue; // grandstand lawn
    trees.push({ x, y, r: 23 + rand() * 27, tone: rand() });
    void near;
  }
  for (let i = 0; i < track.samples.length; i += 26) {
    const c = track.samples[i];
    const side = (i / 26) % 2 === 0 ? 1 : -1;
    tyres.push({ x: c.x + c.nx * side * (track.width / 2 + 26), y: c.y + c.ny * side * (track.width / 2 + 26) });
  }
  for (let i = 0; i < track.samples.length; i += 52) {
    const c = track.samples[i];
    flags.push({ x: c.x - c.nx * (track.width / 2 + 40), y: c.y - c.ny * (track.width / 2 + 40), hue: (i / 52) % 5 });
  }
  return { trees, tyres, flags };
}
