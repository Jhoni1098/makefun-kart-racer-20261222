// main.js — Turbo Tumble GP: race state machine (title, countdown, racing,
// results), keyboard + mouse input, camera, and the glue between physics,
// items, particles and sound. URL params ?shot=grid|race|items|finish stage
// deterministic scenes for screenshots; ?demo runs an autopilot race.

import { buildTrack, itemBoxRows, gridSlots, plantScenery, pointAt } from './track.js';
import { ROSTER, makeKart, stepKart, aiControls, collideKarts } from './karts.js';
import { rollItem, updateItemBoxes, useItem, updateHazards } from './items.js';
import { drawWorld, spawnParticles } from './render.js';
import { drawHud, drawCountdown, drawTitle, drawResults } from './hud.js';
import { ensureAudio, engineSound, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// Deterministic randomness for staged screenshot scenes.
if (shot) {
  let seed = 20261223;
  Math.random = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const track = buildTrack();
const scenery = plantScenery(track);
const TOTAL_LAPS = 4;
// Grid order: the player starts 4th, with three rivals to hunt down.
const GRID_ORDER = [1, 2, 3, 0, 4, 5, 6, 7];

const state = {
  track, scenery, totalLaps: TOTAL_LAPS,
  phase: 'title', time: 0, raceTime: 0, countdown: 0,
  karts: [], boxes: [], hazards: [], particles: [], standings: [],
  message: '', messageUntil: 0, bestLap: Infinity, lapStart: 0,
  wrongWay: false, finishDelay: 0,
};
const camera = { x: 0, y: 0 };
const keys = new Set();
const mouse = { down: false, x: 640, y: 360, clicked: false };
let throttlePressedAt = -99;
let lastCountdownBeep = 99;

function resetRace() {
  const slots = gridSlots(track);
  state.karts = ROSTER.map((roster, i) => {
    const slotIndex = GRID_ORDER.indexOf(i);
    const kart = makeKart(roster, slots[slotIndex], i === 0);
    kart.number = i + 1;
    kart.itemTimer = 0;
    kart.prevLap = 1;
    return kart;
  });
  state.boxes = itemBoxRows(track);
  state.hazards = [];
  state.particles = [];
  state.raceTime = 0;
  state.bestLap = Infinity;
  state.lapStart = 0;
  state.message = '';
  state.finishDelay = 0;
  updateStandings();
  snapCamera();
}

function updateStandings() {
  state.standings = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  state.standings.forEach((kart, i) => { kart.position = i + 1; });
}

function snapCamera() {
  const p = state.karts[0];
  camera.x = clamp(p.x - 640, 0, 2600 - 1280);
  camera.y = clamp(p.y - 360, 0, 1900 - 720);
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function showMessage(text, seconds = 2.2) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

function playerControls() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  let steer = (right ? 1 : 0) - (left ? 1 : 0);
  const kart = state.karts[0];
  if (mouse.down && steer === 0) {
    // Hold the mouse: steer toward the pointer, drive while it is held.
    const dx = mouse.x - 640, dy = mouse.y - 360;
    if (Math.hypot(dx, dy) > 46) {
      const wanted = Math.atan2(dy, dx);
      let diff = wanted - kart.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steer = clamp(diff * 2.2, -1, 1);
    }
  }
  return {
    throttle: keys.has('arrowup') || keys.has('w') || mouse.down ? 1 : 0,
    brake: keys.has('arrowdown') || keys.has('s') ? 1 : 0,
    steer,
    drift: keys.has('shift') || keys.has(' '),
  };
}

function handleEvents(events) {
  for (const e of events) {
    const kart = e.kart;
    if (e.type === 'pickup') {
      spawnParticles(state.particles, 'sparkle', e.x, e.y, '#7be7ff');
      if (kart.isPlayer) sfx.pickup();
    } else if (e.type === 'boost' || e.type === 'miniturbo') {
      spawnParticles(state.particles, 'sparkle', kart.x, kart.y, '#ff9a3d');
      if (kart.isPlayer) sfx.boost();
    } else if (e.type === 'shield') {
      if (kart.isPlayer) sfx.shield();
    } else if (e.type === 'shieldPop') {
      spawnParticles(state.particles, 'sparkle', e.x, e.y, '#7be7ff');
      if (kart.isPlayer) showMessage('SHIELD SAVED YOU!', 1.6);
    } else if (e.type === 'spin') {
      spawnParticles(state.particles, 'sparkle', e.x, e.y, '#ffd23f');
      if (kart.isPlayer) { sfx.spin(); showMessage('SPUN OUT!', 1.5); }
    } else if (e.type === 'sprocketFire') {
      if (kart.isPlayer) sfx.sprocket();
    }
  }
}

function update(dt) {
  state.time += dt;
  const events = [];
  const player = state.karts[0];

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const whole = Math.ceil(state.countdown);
    if (whole !== lastCountdownBeep && whole >= 1 && whole <= 3) {
      lastCountdownBeep = whole;
      sfx.countBeep();
    }
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.raceTime = 0;
      state.lapStart = 0;
      sfx.goBeep();
      showMessage('GO!', 1.1);
      // Rocket start: throttle tapped in the last second before GO.
      if (playerControls().throttle && throttlePressedAt > -1.05 && throttlePressedAt < 0) {
        player.boost = 0.85;
        showMessage('ROCKET START!', 1.4);
      }
    }
  }

  const racing = state.phase === 'racing' || state.phase === 'finished';
  const demo = state.phase === 'title';
  if (racing) state.raceTime += dt;

  if (racing || demo) {
    for (const kart of state.karts) {
      let ctl;
      if (kart.isPlayer && !demo && !shot) ctl = playerControls();
      else if (kart.isPlayer && shot === 'race') ctl = aiControls(kart, dt, track, kart.progress, state.time);
      else ctl = aiControls(kart, dt, track, player.progress, state.time);
      if (kart.finished) ctl = { throttle: 0.55, brake: 0, steer: ctl.steer, drift: false };
      stepKart(kart, ctl, dt, track, events);
      if (kart.drift !== 0 && kart.speed > 220 && Math.random() < 0.75) {
        spawnParticles(state.particles, 'smoke',
          kart.x - Math.cos(kart.angle) * 24, kart.y - Math.sin(kart.angle) * 24);
      }
      if (kart.roulette > 0) {
        kart.roulette -= dt;
        if (kart.roulette <= 0) {
          kart.item = rollItem(kart.position || 4);
          kart.itemTimer = 1.2 + Math.random() * 3;
          if (kart.isPlayer) sfx.itemReady();
        }
      }
      // Rivals use their items on their own schedule.
      if (!kart.isPlayer && kart.item && racing) {
        kart.itemTimer -= dt;
        if (kart.itemTimer <= 0) useItem(kart, state.karts, state.hazards, events);
      }
      // Lap and finish bookkeeping.
      if (racing && !kart.finished && kart.progress >= TOTAL_LAPS * track.length) {
        kart.finished = true;
        kart.finishTime = state.raceTime;
        if (kart.isPlayer) {
          state.finishDelay = 1.6;
          sfx.finish();
          spawnParticles(state.particles, 'confetti', kart.x, kart.y);
          showMessage('FINISH!', 2.4);
        }
      }
      if (kart.isPlayer && racing && kart.lap !== kart.prevLap && kart.lap <= TOTAL_LAPS) {
        const lapTime = state.raceTime - state.lapStart;
        if (kart.prevLap >= 1 && lapTime > 8) state.bestLap = Math.min(state.bestLap, lapTime);
        state.lapStart = state.raceTime;
        sfx.lap();
        showMessage(kart.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${kart.lap}`, 2.2);
      }
      kart.prevLap = kart.lap;
    }
    collideKarts(state.karts);
    updateItemBoxes(state.boxes, state.karts, dt, events);
    updateHazards(state.hazards, state.karts, dt, events);
    updateStandings();

    // Wrong-way warning from velocity against the track tangent.
    const here = pointAt(track, player.s, 0);
    const along = player.vx * here.tx + player.vy * here.ty;
    state.wrongWay = state.phase === 'racing' && along < -90 && player.speed > 160;

    if (state.finishDelay > 0) {
      state.finishDelay -= dt;
      if (state.finishDelay <= 0) state.phase = 'finished';
    }
  }

  handleEvents(events);

  // Camera follows the player with velocity lookahead.
  const lookX = player.x + player.vx * 0.32 - 640;
  const lookY = player.y + player.vy * 0.32 - 360;
  const ease = state.phase === 'title' ? 0.02 : Math.min(1, dt * 4.2);
  camera.x += (clamp(lookX, 0, 2600 - 1280) - camera.x) * ease;
  camera.y += (clamp(lookY, 0, 1900 - 720) - camera.y) * ease;

  engineSound(clamp(player.speed / 640, 0, 1), state.phase === 'racing');
}

function render(dt) {
  drawWorld(ctx, state, camera, { w: 1280, h: 720 }, dt);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'finished') { drawHud(ctx, state); drawResults(ctx, state); }
  else {
    drawHud(ctx, state);
    if (state.phase === 'countdown') drawCountdown(ctx, state);
  }
}

function startCountdown() {
  ensureAudio();
  resetRace();
  state.phase = 'countdown';
  state.countdown = 3.6;
  lastCountdownBeep = 99;
  throttlePressedAt = -99;
}

// ---- input ---------------------------------------------------------------
addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if ((key === 'arrowup' || key === 'w') && !keys.has(key) && state.phase === 'countdown') {
    throttlePressedAt = -state.countdown;
  }
  keys.add(key);
  ensureAudio();
  if (key === 'e' && state.phase === 'racing') {
    useItem(state.karts[0], state.karts, state.hazards, []);
  }
  if (key === 'enter' && (state.phase === 'title' || state.phase === 'finished')) startCountdown();
  if (key === 'r' && state.phase !== 'title') startCountdown();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) / rect.width * 1280;
  mouse.y = (e.clientY - rect.top) / rect.height * 720;
}
canvas.addEventListener('pointerdown', e => {
  canvasPoint(e);
  mouse.down = true;
  ensureAudio();
  if (state.phase === 'title' || state.phase === 'finished') startCountdown();
  else if (state.phase === 'racing') useItem(state.karts[0], state.karts, state.hazards, []);
});
addEventListener('pointermove', canvasPoint);
addEventListener('pointerup', () => { mouse.down = false; });

// ---- staged scenes for screenshots ----------------------------------------
function placeKart(kart, s, lateral, speed) {
  const p = pointAt(track, s, lateral);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed;
  kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed;
  kart.progress = s;
  kart.s = ((s % track.length) + track.length) % track.length;
  kart.lap = Math.max(1, Math.floor(s / track.length) + 1);
  kart.prevLap = kart.lap;
  // Seed the nearest-sample hint near the staged spot.
  let best = 0, bestD = Infinity;
  track.samples.forEach((c, i) => {
    const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  });
  kart.sampleIndex = best;
}

function stageShot(kind) {
  resetRace();
  const L = track.length;
  const [player, zara, milo, juno, pip, rex, ivy, otto] = state.karts;
  if (kind === 'grid') {
    state.phase = 'countdown';
    state.countdown = 2.35;
    camera.x = clamp(player.x - 760, 0, 2600 - 1280);
    camera.y = clamp(player.y - 430, 0, 1900 - 720);
  } else if (kind === 'race') {
    // Final lap, player boosting through the pack past an item row.
    state.phase = 'racing';
    state.raceTime = 41.6; state.bestLap = 13.9; state.lapStart = 28.1;
    const base = 3 * L + L * 0.082;
    placeKart(zara, base + 150, -44, 452);
    placeKart(player, base + 60, 30, 560);
    placeKart(juno, base + 8, -58, 448);
    placeKart(milo, base - 66, 52, 440);
    placeKart(pip, base - 150, -30, 428);
    placeKart(rex, base - 235, 44, 420);
    placeKart(ivy, base - 330, -48, 408);
    placeKart(otto, base - 430, 26, 396);
    player.boost = 1.2;
    player.item = 'sprocket';
    zara.shield = 6;
    juno.drift = 1; juno.driftCharge = 1.1;
    showMessage('FINAL LAP!', 99);
    state.messageUntil = 99;
    snapCamera();
    camera.x = clamp(player.x - 465, 0, 2600 - 1280);
    camera.y = clamp(player.y - 400, 0, 1900 - 720);
  } else if (kind === 'items') {
    // Player holding a sprocket, peel and sprocket live, boxes ahead.
    state.phase = 'racing';
    state.raceTime = 24.8; state.bestLap = 14.6; state.lapStart = 14.9;
    const base = L + L * 0.265;
    placeKart(milo, base + 195, -40, 446);
    placeKart(player, base + 40, 34, 470);
    placeKart(zara, base - 60, -52, 452);
    placeKart(juno, base - 150, 48, 438);
    placeKart(pip, base - 235, -26, 424);
    placeKart(rex, base - 320, 40, 414);
    placeKart(ivy, base - 405, -44, 402);
    placeKart(otto, base - 490, 24, 390);
    player.item = 'boost';
    zara.shield = 7;
    const peelAt = pointAt(track, base + 128, 58);
    state.hazards.push({ kind: 'peel', owner: milo, age: 2, x: peelAt.x, y: peelAt.y });
    const sprocketAt = pointAt(track, base + 118, -6);
    state.hazards.push({
      kind: 'sprocket', owner: player, target: milo, age: 1,
      x: sprocketAt.x, y: sprocketAt.y, angle: sprocketAt.angle, speed: 560,
    });
    snapCamera();
    camera.x = clamp(player.x - 520, 0, 2600 - 1280);
    camera.y = clamp(player.y - 455, 0, 1900 - 720);
  } else if (kind === 'finish') {
    // Crossing the chequered line first, confetti in the air.
    state.phase = 'racing';
    state.raceTime = 54.2; state.bestLap = 13.6; state.lapStart = 41.0;
    const base = 4 * L;
    placeKart(player, base + 185, -18, 520);
    placeKart(zara, base - 210, 42, 455);
    placeKart(juno, base - 330, -48, 446);
    placeKart(milo, base - 470, 30, 438);
    placeKart(pip, base - 620, -38, 424);
    placeKart(rex, base - 780, 46, 412);
    placeKart(ivy, base - 950, -30, 400);
    placeKart(otto, base - 1130, 22, 388);
    player.finished = true;
    player.finishTime = 54.2;
    player.boost = 0.9;
    spawnParticles(state.particles, 'confetti', player.x, player.y - 30);
    spawnParticles(state.particles, 'confetti', player.x + 130, player.y - 90);
    showMessage('★ 1st — YOU WIN! ★', 99);
    state.messageUntil = 99;
    snapCamera();
    camera.x = clamp(player.x - 760, 0, 2600 - 1280);
    camera.y = clamp(player.y - 430, 0, 1900 - 720);
  }
  updateStandings();
  // Let smoke and confetti bloom, then freeze the frame for the camera.
  for (let i = 0; i < 26; i++) {
    if ((kind === 'race' || kind === 'items') && i % 3 === 0) {
      spawnParticles(state.particles, 'smoke',
        juno.x - Math.cos(juno.angle) * 24, juno.y - Math.sin(juno.angle) * 24, null, 2);
    }
    render(1 / 60);
  }
  state.time = 12.34;
}

resetRace();
if (shot) stageShot(shot);
else if (params.has('demo')) { state.phase = 'racing'; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  render(shot ? 0 : dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
