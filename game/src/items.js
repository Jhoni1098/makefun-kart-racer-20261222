// items.js — item boxes and the four pickups: Comet Boost, Bubble Shield,
// Slip Peel and the Seeker Sprocket. Position-weighted so trailing karts get
// the comeback tools and the leader mostly gets defence.

export const ITEMS = {
  boost:   { name: 'Comet Boost',    icon: '»', color: '#ff7a1a' },
  shield:  { name: 'Bubble Shield',  icon: '◎', color: '#37c8e0' },
  peel:    { name: 'Slip Peel',      icon: '◐', color: '#ffd23f' },
  sprocket:{ name: 'Seeker Sprocket',icon: '✦', color: '#b06ee8' },
};

// Roulette odds by race position (1st .. 8th): comebacks live at the back.
const ODDS = [
  ['peel', 'shield', 'peel', 'shield', 'boost'],
  ['peel', 'shield', 'boost', 'peel', 'shield'],
  ['boost', 'peel', 'shield', 'sprocket', 'boost'],
  ['boost', 'sprocket', 'peel', 'boost', 'shield'],
  ['sprocket', 'boost', 'sprocket', 'boost', 'peel'],
  ['sprocket', 'boost', 'boost', 'sprocket', 'shield'],
  ['boost', 'sprocket', 'boost', 'sprocket', 'boost'],
  ['boost', 'boost', 'sprocket', 'boost', 'sprocket'],
];

export function rollItem(position) {
  const table = ODDS[Math.max(0, Math.min(7, position - 1))];
  return table[Math.floor(Math.random() * table.length)];
}

// Boxes respawn after a few seconds; driving through one starts the roulette.
export function updateItemBoxes(boxes, karts, dt, events) {
  for (const box of boxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    for (const kart of karts) {
      if (kart.item || kart.roulette > 0 || kart.finished) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 40) {
        box.taken = 6;
        kart.roulette = 0.9;
        events.push({ type: 'pickup', kart, x: box.x, y: box.y });
        break;
      }
    }
  }
}

// Fire the held item. Peels drop behind, sprockets hunt the kart ahead.
export function useItem(kart, karts, hazards, events) {
  const kind = kart.item;
  if (!kind) return;
  kart.item = null;
  if (kind === 'boost') {
    kart.boost = Math.max(kart.boost, 1.5);
    events.push({ type: 'boost', kart });
  } else if (kind === 'shield') {
    kart.shield = 9;
    events.push({ type: 'shield', kart });
  } else if (kind === 'peel') {
    hazards.push({
      kind: 'peel', owner: kart, age: 0,
      x: kart.x - Math.cos(kart.angle) * 44,
      y: kart.y - Math.sin(kart.angle) * 44,
    });
    events.push({ type: 'peelDrop', kart });
  } else if (kind === 'sprocket') {
    const ahead = karts
      .filter(k => k !== kart && !k.finished && k.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    hazards.push({
      kind: 'sprocket', owner: kart, target: ahead || null, age: 0,
      x: kart.x + Math.cos(kart.angle) * 40,
      y: kart.y + Math.sin(kart.angle) * 40,
      angle: kart.angle, speed: 560,
    });
    events.push({ type: 'sprocketFire', kart });
  }
}

function hitKart(kart, events, x, y) {
  if (kart.shield > 0) {
    kart.shield = 0;
    events.push({ type: 'shieldPop', kart, x, y });
    return;
  }
  if (kart.spin > 0) return; // one spin per hit, never a stun-lock
  kart.spin = 1.05;
  kart.vx *= 0.25; kart.vy *= 0.25;
  kart.boost = 0;
  events.push({ type: 'spin', kart, x, y });
}

export function updateHazards(hazards, karts, dt, events) {
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    h.age += dt;
    if (h.kind === 'sprocket') {
      if (h.target && !h.target.finished) {
        const wanted = Math.atan2(h.target.y - h.y, h.target.x - h.x);
        let diff = wanted - h.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        h.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
      }
      h.x += Math.cos(h.angle) * h.speed * dt;
      h.y += Math.sin(h.angle) * h.speed * dt;
      if (h.age > 7) { hazards.splice(i, 1); continue; }
    }
    for (const kart of karts) {
      if (kart.finished) continue;
      if (h.kind === 'peel' && kart === h.owner && h.age < 1.2) continue;
      if (h.kind === 'sprocket' && kart === h.owner) continue;
      if (Math.hypot(kart.x - h.x, kart.y - h.y) < 34) {
        hitKart(kart, events, h.x, h.y);
        hazards.splice(i, 1);
        break;
      }
    }
  }
}
