// karts.js — the eight racers: roster, arcade kart physics (drift, mini-turbo,
// off-road drag, spins) and the rival AI that hunts the racing line.

import { pointAt, nearestSample, surfaceAt } from './track.js';

export const ROSTER = [
  { name: 'You',  body: '#e63b2e', trim: '#ffd23f', helmet: '#fff3d6', skill: 1.00 },
  { name: 'Zara', body: '#7b2ff7', trim: '#37e0c8', helmet: '#f3e8ff', skill: 0.997 },
  { name: 'Milo', body: '#1d9bf0', trim: '#ffffff', helmet: '#e3f2ff', skill: 0.986 },
  { name: 'Juno', body: '#ff8a00', trim: '#5b2ee5', helmet: '#fff0dd', skill: 0.991 },
  { name: 'Pip',  body: '#22b573', trim: '#ffe45e', helmet: '#eafff3', skill: 0.976 },
  { name: 'Rex',  body: '#f24e7e', trim: '#2b2b3a', helmet: '#ffe6ef', skill: 0.982 },
  { name: 'Ivy',  body: '#00b8a9', trim: '#ffdf6b', helmet: '#e0fffa', skill: 0.970 },
  { name: 'Otto', body: '#f5c518', trim: '#2743c7', helmet: '#fff8dd', skill: 0.964 },
];

export function makeKart(roster, slot, isPlayer) {
  return {
    ...roster, isPlayer,
    x: slot.x, y: slot.y, angle: slot.angle, vx: 0, vy: 0,
    speed: 0, steerVis: 0, drift: 0, driftCharge: 0, boost: 0,
    spin: 0, shield: 0, item: null, roulette: 0,
    sampleIndex: 0, s: slot.s, lateral: 0, progress: slot.s, lap: 1,
    finished: false, finishTime: 0, lane: (Math.random() * 2 - 1) * 52,
    laneTimer: Math.random() * 4, wobble: Math.random() * Math.PI * 2,
  };
}

const SURFACE = {
  road:  { grip: 7.5, drag: 0.55, top: 1.0 },
  dirt:  { grip: 5.2, drag: 0.85, top: 0.82 },
  grass: { grip: 4.2, drag: 1.55, top: 0.52 },
  water: { grip: 3.4, drag: 2.1,  top: 0.38 },
};

// One physics step. `ctl` = { throttle, brake, steer (-1..1), drift }.
export function stepKart(kart, ctl, dt, track, events) {
  const near = nearestSample(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  kart.lateral = near.lateral;
  // Unwrap arc length so progress keeps counting across the start line.
  let ds = near.s - ((kart.s % track.length) + track.length) % track.length;
  if (ds > track.length / 2) ds -= track.length;
  if (ds < -track.length / 2) ds += track.length;
  if (Math.abs(ds) < 400) kart.progress += ds;
  kart.s = near.s;
  const surface = surfaceAt(track, kart.x, kart.y, near);
  kart.surface = surface;
  const surf = SURFACE[surface];

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    ctl = { throttle: 0, brake: 0, steer: 0, drift: false };
  }
  kart.boost = Math.max(0, kart.boost - dt);
  kart.shield = Math.max(0, kart.shield - dt);

  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  const fwdSpeed = kart.vx * fx + kart.vy * fy;
  const topSpeed = 470 * surf.top * (kart.isPlayer ? 1 : kart.skill) + (kart.boost > 0 ? 230 : 0);

  // Drift: hold it while steering to swing the tail out and charge a boost.
  const wantDrift = ctl.drift && Math.abs(ctl.steer) > 0.25 && fwdSpeed > 190;
  if (wantDrift && kart.drift === 0) kart.drift = Math.sign(ctl.steer);
  if (!ctl.drift || fwdSpeed < 130) {
    if (kart.drift !== 0 && kart.driftCharge > 0.85) {
      kart.boost = Math.max(kart.boost, 0.75);
      events.push({ type: 'miniturbo', kart });
    }
    kart.drift = 0; kart.driftCharge = 0;
  }
  if (kart.drift !== 0) kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);

  const steerRate = (kart.drift !== 0 ? 2.55 : 1.95) * Math.min(1, Math.abs(fwdSpeed) / 210);
  kart.angle += ctl.steer * steerRate * dt * (fwdSpeed < 0 ? -1 : 1);
  kart.steerVis += ((ctl.steer || 0) - kart.steerVis) * Math.min(1, dt * 10);

  let accel = 0;
  if (ctl.throttle) accel += fwdSpeed < topSpeed ? 340 : 0;
  if (ctl.brake) accel -= fwdSpeed > 30 ? 460 : 190;
  if (kart.boost > 0) accel += 520;
  kart.vx += fx * accel * dt;
  kart.vy += fy * accel * dt;

  // Grip: kill sideways velocity, harder on tarmac than on grass. Drifting
  // keeps some slide so the kart visibly hangs its tail out.
  const rx = -fy, ry = fx;
  const latSpeed = kart.vx * rx + kart.vy * ry;
  const gripKill = Math.min(1, surf.grip * (kart.drift !== 0 ? 0.42 : 1) * dt);
  kart.vx -= rx * latSpeed * gripKill;
  kart.vy -= ry * latSpeed * gripKill;
  const drag = Math.exp(-surf.drag * dt * (ctl.throttle ? 0.35 : 1));
  kart.vx *= drag; kart.vy *= drag;

  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.x = Math.max(30, Math.min(2570, kart.x));
  kart.y = Math.max(30, Math.min(1870, kart.y));
  kart.speed = Math.hypot(kart.vx, kart.vy);
  kart.lap = Math.max(1, Math.floor(kart.progress / track.length) + 1);
}

// Rival brain: chase a point ahead on the racing line, wander between lanes,
// brake for sharp bends, and get a gentle rubber-band so races stay close.
export function aiControls(kart, dt, track, playerProgress, time) {
  kart.laneTimer -= dt;
  if (kart.laneTimer <= 0) {
    kart.laneTimer = 2.5 + Math.random() * 4;
    kart.lane = (Math.random() * 2 - 1) * 58;
  }
  const lookAhead = 150 + kart.speed * 0.42;
  const target = pointAt(track, kart.progress + lookAhead, kart.lane);
  const wanted = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = wanted - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const bend = Math.abs(diff);
  const gap = playerProgress - kart.progress;
  const rubber = Math.max(-0.045, Math.min(0.055, gap / 26000));
  kart.skillNow = kart.skill + rubber;
  const throttle = bend > 1.05 && kart.speed > 300 ? 0 : 1;
  return {
    throttle,
    brake: bend > 1.25 && kart.speed > 330 ? 1 : 0,
    steer,
    drift: bend > 0.62 && kart.speed > 300 && Math.sin(time * 0.7 + kart.wobble) > 0.2,
  };
}

// Soft body contact: karts shove each other instead of passing through.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 46) {
        const push = (46 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const bump = 26;
        a.vx -= ux * bump; a.vy -= uy * bump;
        b.vx += ux * bump; b.vy += uy * bump;
      }
    }
  }
}
