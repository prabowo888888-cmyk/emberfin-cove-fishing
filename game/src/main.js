// Emberfin Cove — main loop and game state. Hold to charge a cast,
// release to throw, read the bobber's nibbles, strike on the bite, then
// play the tension while the fish fights. Sell the day's catch and
// upgrade rod, line and lure; spots and the passing hours change what
// swims up to your bait.

import { SPECIES, rollSpecies, rollCatch, drawFish } from './fish-species.js';
import {
  W, H, SURFACE_Y, SPOTS, paletteForHour, drawSkyAndWater,
  drawSpotScenery, drawDock, drawAnglerAndRod, drawBobber,
} from './scene-render.js';
import {
  castTargetX, safeTensionMax, startFight, stepFight, fightFishX,
  makeParticles, spawnSplash, stepParticles, drawParticles,
} from './cast-and-reel.js';
import {
  GEAR, gearPrice, panelHit, spotTabHit, drawHud, drawCatchLogAndShop,
  drawPowerMeter, drawTensionMeter, drawBanner, drawCatchCard,
} from './shop-and-log.js';
import { bindInput, fitCanvasToWindow } from './input.js';
import { unlockAudio, sfx } from './sound.js';
import { applyShotScene, seededRandom } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
fitCanvasToWindow(canvas);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const rand = shotName ? seededRandom(Number(params.get('seed') || 7)) : Math.random;

const state = {
  time: 0,
  hour: 16.9, // start in late-afternoon light, golden hour approaching
  spotIndex: 0,
  caughtCount: 0,
  coins: 20,
  gear: { rod: 0, line: 0, lure: 0 },
  log: [],
  phase: 'idle',
  power: 0,
  powerDir: 1,
  castAnim: null,
  bobber: null,
  wait: null,
  waitingFish: null,
  fight: null,
  holding: false,
  banner: null,
  toast: null,
  card: null,
  messageTimer: 0,
  panelVisible: true,
  particles: makeParticles(),
  rodTip: { x: 462, y: 92 },
  reelClickTimer: 0,
  frozen: false,
  rand,
};

function announce(text) { if (statusEl) statusEl.textContent = text; }
function spot() { return SPOTS[state.spotIndex]; }
function showBanner(text, sub, color) { state.banner = { text, sub, color }; }
function showToast(text) { state.toast = { text, until: state.time + 2.2 }; }

// Ambient silhouettes drifting under the surface, restocked per spot.
let ambientFish = [];
function restockAmbientFish() {
  const pool = SPECIES.filter((s) => s.spots.includes(spot().id));
  ambientFish = Array.from({ length: 7 }, (_, i) => ({
    species: pool[Math.floor(rand() * pool.length)],
    x: 380 + rand() * 820,
    y: SURFACE_Y + 56 + rand() * 150 * (0.5 + spot().depth),
    dir: rand() < 0.5 ? -1 : 1,
    speed: 12 + rand() * 22,
    length: 46 + rand() * 44,
    phase: rand() * Math.PI * 2,
    seed: i * 1.7,
  }));
}
restockAmbientFish();

// --- Player actions ---------------------------------------------------------

function actionDown() {
  unlockAudio();
  if (state.frozen) return;
  state.holding = true;
  if (state.phase === 'idle') {
    state.phase = 'charging';
    state.power = 0;
    state.powerDir = 1;
    state.banner = null;
  } else if (state.phase === 'waiting') {
    // Striking at a nibble spooks the fish: patience is the mechanic.
    sfx.splash(false);
    showBanner('Too soon!', 'It spooked — wait for the real bite', '#f2a7a7');
    endAttempt(1.5);
  } else if (state.phase === 'bite') {
    hookFish();
  } else if (state.phase === 'landed') {
    state.phase = 'idle';
    state.card = null;
  }
}

function actionUp() {
  if (state.frozen) return;
  state.holding = false;
  if (state.phase === 'charging') throwCast();
}

function throwCast() {
  const targetX = castTargetX(state.power, state.gear.rod);
  state.castFraction = state.power;
  state.castAnim = {
    t: 0, dur: 0.78,
    fromX: state.rodTip.x, fromY: state.rodTip.y,
    toX: targetX, toY: SURFACE_Y,
  };
  state.phase = 'casting';
  sfx.castWhoosh();
}

function bobberLanded() {
  const x = state.castAnim.toX;
  state.bobber = { x, y: SURFACE_Y, dip: 0 };
  state.castAnim = null;
  spawnSplash(state.particles, x, SURFACE_Y, 0.55, rand);
  sfx.splash(false);
  const species = rollSpecies(spot().id, state.hour, state.castFraction, state.gear.lure, rand);
  const fromLeft = rand() < 0.5;
  state.waitingFish = {
    species,
    x: x + (fromLeft ? -280 : 280),
    y: SURFACE_Y + 40 + spot().depth * 90,
    dir: fromLeft ? 1 : -1,
  };
  state.wait = {
    species,
    timer: 1.4 + rand() * 2.6,
    nibblesLeft: 1 + Math.floor(rand() * 3),
    nibbleAnim: 0,
  };
  state.phase = 'waiting';
}

function startBite() {
  state.phase = 'bite';
  state.bobber.dip = 14;
  state.biteTimer = Math.max(0.68, 1.0 - state.wait.species.fight * 0.09);
  spawnSplash(state.particles, state.bobber.x, SURFACE_Y + 2, 0.9, rand);
  sfx.splash(true);
  sfx.biteAlarm();
  showBanner('BITE!', 'Press Space or click to hook it!', '#ffd76a');
  announce('A fish is biting! Press Space to hook it.');
}

function hookFish() {
  const species = state.wait.species;
  const catchInfo = rollCatch(species, state.castFraction, rand);
  state.fight = startFight(species, catchInfo, state.bobber.x);
  state.phase = 'reeling';
  state.banner = null;
  state.waitingFish = null;
  spawnSplash(state.particles, state.bobber.x, SURFACE_Y + 2, 1, rand);
  sfx.hookSet();
  announce(`Hooked a ${species.name}! Hold to reel, ease off when tension is red.`);
}

function endAttempt(messageSeconds) {
  state.phase = 'message';
  state.messageTimer = messageSeconds;
  state.bobber = null;
  state.wait = null;
  state.waitingFish = null;
  state.fight = null;
}

function landFish() {
  const { species, kg, coins } = state.fight;
  const entry = { speciesId: species.id, name: species.name, kg, coins, sold: false };
  state.log.push(entry);
  state.caughtCount += 1;
  state.card = entry;
  state.phase = 'landed';
  state.messageTimer = 3.0;
  state.fight = null;
  state.bobber = null;
  spawnSplash(state.particles, 360, SURFACE_Y + 4, 1.1, rand);
  sfx.splash(true);
  sfx.catchChime(species.rarity <= 10);
  announce(`Caught a ${species.name}, ${kg.toFixed(1)} kilograms, worth ${coins} coins.`);
}

function chooseSpot(index) {
  if (index === state.spotIndex || state.phase === 'reeling' || state.phase === 'charging') return;
  state.spotIndex = index;
  state.banner = null;
  endAttempt(0.01);
  state.phase = 'idle';
  restockAmbientFish();
  showToast(`${spot().name} — ${spot().blurb}`);
  announce(`Moved to ${spot().name}. ${spot().blurb}.`);
}

function sellAll() {
  const unsold = state.log.filter((e) => !e.sold);
  if (unsold.length === 0) { sfx.denied(); return; }
  const total = unsold.reduce((s, e) => s + e.coins, 0);
  unsold.forEach((e) => { e.sold = true; });
  state.coins += total;
  sfx.coinSell();
  showToast(`Sold ${unsold.length} fish for ${total} coins`);
  announce(`Sold your catch for ${total} coins.`);
}

function buyGear(gearId) {
  const level = state.gear[gearId];
  const price = gearPrice(gearId, level);
  const gear = GEAR.find((g) => g.id === gearId);
  if (price === null) { sfx.denied(); return; }
  if (state.coins < price) {
    sfx.denied();
    showToast(`Need ${price} coins for ${gear.name}`);
    return;
  }
  state.coins -= price;
  state.gear[gearId] += 1;
  sfx.buyUpgrade();
  showToast(`${gear.name} upgraded to level ${state.gear[gearId]}!`);
  announce(`${gear.name} upgraded to level ${state.gear[gearId]}.`);
}

bindInput(canvas, {
  actionDown,
  actionUp,
  chooseSpot,
  sellAll,
  togglePanel() { state.panelVisible = !state.panelVisible; },
  panelClick(x, y) {
    unlockAudio();
    const tab = spotTabHit(x, y);
    if (tab !== null) { chooseSpot(tab); return true; }
    if (!state.panelVisible) return false;
    const hit = panelHit(x, y);
    if (!hit) return false;
    if (hit.type === 'sell') sellAll();
    else if (hit.type === 'gear') buyGear(hit.id);
    return true;
  },
  pointerMove() {},
});

// --- Simulation -------------------------------------------------------------

function update(dt) {
  state.time += dt;
  // A fishing day runs 06:00–22:30 in about seven real minutes.
  state.hour += dt * (16.5 / 420);
  if (state.hour >= 22.5) {
    state.hour = 6;
    state.log = [];
    state.caughtCount = 0;
    showBanner('A new day dawns', "Yesterday's log is cleared — coins and gear stay", '#ffd76a');
    state.phase = state.phase === 'reeling' ? state.phase : 'message';
    state.messageTimer = 2.4;
  }
  stepParticles(state.particles, dt);

  for (const fish of ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 5;
    if (fish.x < 340) fish.dir = 1;
    if (fish.x > 1240) fish.dir = -1;
  }

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 0.8;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting') {
    const anim = state.castAnim;
    anim.t += dt / anim.dur;
    if (anim.t >= 1) bobberLanded();
  } else if (state.phase === 'waiting') {
    const wait = state.wait;
    const fish = state.waitingFish;
    // The fish drifts in and hovers under the bobber, nosing the bait.
    const targetX = state.bobber.x - fish.dir * 34;
    fish.x += Math.sign(targetX - fish.x) * Math.min(Math.abs(targetX - fish.x), 62 * dt);
    fish.y += ((SURFACE_Y + 44) - fish.y) * dt * 1.4;
    wait.timer -= dt;
    if (wait.nibbleAnim > 0) {
      wait.nibbleAnim -= dt;
      state.bobber.dip = Math.sin(Math.max(0, wait.nibbleAnim) / 0.4 * Math.PI) * 6;
    } else {
      state.bobber.dip *= 0.8;
    }
    if (wait.timer <= 0) {
      if (wait.nibblesLeft > 0) {
        wait.nibblesLeft -= 1;
        wait.nibbleAnim = 0.4;
        wait.timer = 0.8 + rand() * 1.5;
        state.particles.rings.push({ x: state.bobber.x, y: SURFACE_Y + 3, radius: 5, alpha: 0.6, speed: 52 });
        sfx.nibble();
      } else {
        startBite();
      }
    }
  } else if (state.phase === 'bite') {
    state.biteTimer -= dt;
    state.bobber.x += Math.sin(state.time * 26) * 0.7;
    if (state.biteTimer <= 0) {
      showBanner('It got away…', 'Strike the moment the bobber plunges', '#f2a7a7');
      endAttempt(1.6);
    }
  } else if (state.phase === 'reeling') {
    const wasLeaping = state.fight.leap > 0.05;
    const outcome = stepFight(state.fight, state.holding, dt, state.gear.line, rand);
    if (state.holding) {
      state.reelClickTimer -= dt;
      if (state.reelClickTimer <= 0) { sfx.reelClick(); state.reelClickTimer = 0.09; }
    }
    if (!wasLeaping && state.fight.leap > 0.05) {
      spawnSplash(state.particles, fightFishX(state.fight), SURFACE_Y + 3, 0.9, rand);
      sfx.splash(true);
    }
    if (outcome === 'landed') landFish();
    else if (outcome === 'snapped') {
      sfx.lineSnap();
      showBanner('Line snapped!', 'Ease off when tension hits the red', '#f28a6a');
      endAttempt(1.8);
    } else if (outcome === 'escaped') {
      showBanner('It shook free…', 'Keep steady pressure in the green', '#f2a7a7');
      endAttempt(1.8);
    }
  } else if (state.phase === 'message' || state.phase === 'landed') {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) {
      state.phase = 'idle';
      state.banner = null;
      state.card = null;
    }
  }
}

// --- Rendering --------------------------------------------------------------

function drawLineTo(ctx2, tip, targetX, targetY, sag) {
  ctx2.strokeStyle = 'rgba(245,250,255,0.92)';
  ctx2.lineWidth = 2;
  ctx2.beginPath();
  ctx2.moveTo(tip.x, tip.y);
  ctx2.quadraticCurveTo((tip.x + targetX) / 2, Math.max(tip.y, targetY) + sag, targetX, targetY);
  ctx2.stroke();
}

function fishLengthForKg(kg) { return Math.min(214, 96 + kg * 25); }

function render() {
  const pal = paletteForHour(state.hour);
  drawSkyAndWater(ctx, pal, spot().id, state.time);

  // Ambient fish shadows under the surface.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, SURFACE_Y, W, H - SURFACE_Y); ctx.clip();
  for (const fish of ambientFish) {
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(state.time * 1.3 + fish.seed) * 5,
      fish.length, fish.dir, fish.phase, { silhouette: true, alpha: 0.36 });
  }
  ctx.restore();

  drawSpotScenery(ctx, pal, spot().id, state.time);

  // The fish that matters right now: nibbling, biting, or fighting.
  let lineTarget = null;
  let lineSag = 30;
  if (state.waitingFish && (state.phase === 'waiting' || state.phase === 'bite')) {
    const fish = state.waitingFish;
    const tilt = state.phase === 'bite' ? -0.36 * fish.dir : Math.sin(state.time * 2.2) * 0.08;
    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(tilt);
    drawFish(ctx, fish.species, 0, 0, 128, fish.dir, state.time * 7,
      { silhouette: state.phase === 'waiting', alpha: 0.92 });
    ctx.restore();
  }
  if (state.phase === 'reeling' && state.fight) {
    const fight = state.fight;
    const fx = fightFishX(fight);
    const length = fishLengthForKg(fight.kg);
    const angle = fight.jumpPhase >= 0 ? (fight.jumpPhase - 0.5) * 1.15 : Math.sin(state.time * 3) * 0.06;
    ctx.save();
    ctx.translate(fx, fight.fishY);
    ctx.rotate(angle);
    drawFish(ctx, fight.species, 0, 0, length, -1, state.time * (6 + fight.tension * 7), {
      alpha: fight.leap > 0.04 ? 1 : 0.88,
      glow: fight.species.id === 'emberfin',
    });
    ctx.restore();
    lineTarget = { x: fx - length * 0.48, y: fight.fishY - 4 };
    lineSag = Math.max(2, (1 - fight.tension) * 34);
  }

  drawDock(ctx, pal);

  const bend = state.phase === 'reeling' && state.fight ? state.fight.tension * 0.95
    : state.phase === 'charging' ? state.power * 0.32
    : state.phase === 'bite' ? 0.45 : 0.08;
  const pose = state.phase === 'reeling' ? 'reeling'
    : state.phase === 'charging' || state.phase === 'casting' ? 'casting' : 'ready';
  state.rodTip = drawAnglerAndRod(ctx, pal, bend, pose, state.time);

  // Bobber and line, depending on the phase.
  if (state.phase === 'casting' && state.castAnim) {
    const a = state.castAnim;
    const bx = a.fromX + (a.toX - a.fromX) * a.t;
    const by = a.fromY + (a.toY - a.fromY) * a.t - Math.sin(a.t * Math.PI) * 150;
    drawLineTo(ctx, state.rodTip, bx, by, 12);
    drawBobber(ctx, bx, by, 0);
  } else if (state.bobber && ['waiting', 'bite'].includes(state.phase)) {
    const bobY = state.bobber.y + Math.sin(state.time * 2.4) * 1.8;
    drawLineTo(ctx, state.rodTip, state.bobber.x, bobY - 8, 34);
    drawBobber(ctx, state.bobber.x, bobY, state.bobber.dip);
    if (state.phase === 'bite') {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(10,24,36,0.85)'; ctx.lineWidth = 7;
      ctx.strokeText('!', state.bobber.x + 20, SURFACE_Y - 30);
      ctx.fillText('!', state.bobber.x + 20, SURFACE_Y - 30);
    }
  } else if (lineTarget) {
    drawLineTo(ctx, state.rodTip, lineTarget.x, lineTarget.y, lineSag);
  } else if (state.phase === 'idle' || state.phase === 'charging') {
    const hangX = state.rodTip.x + 8 + Math.sin(state.time * 1.7) * 4;
    const hangY = state.rodTip.y + 34;
    drawLineTo(ctx, state.rodTip, hangX, hangY, 4);
    drawBobber(ctx, hangX, hangY + 6, 0);
  }

  drawParticles(ctx, state.particles);
  drawHud(ctx, state);
  if (state.panelVisible) drawCatchLogAndShop(ctx, state);
  if (state.phase === 'charging') drawPowerMeter(ctx, state.power);
  if (state.phase === 'reeling' && state.fight) {
    drawTensionMeter(ctx, state.fight.tension, safeTensionMax(state.gear.line));
  }

  if (state.phase === 'landed' && state.card) {
    const species = SPECIES.find((s) => s.id === state.card.speciesId);
    const spot2 = drawCatchCard(ctx, state.card, species.rarity <= 10);
    drawFish(ctx, species, spot2.cx, spot2.cy, 168, 1, state.time * 5,
      { glow: species.id === 'emberfin' });
  } else if (state.banner) {
    const pulse = state.phase === 'bite' ? 1 + Math.sin(state.time * 14) * 0.05 : 1;
    drawBanner(ctx, state.banner.text, state.banner.sub, state.banner.color, pulse);
  }

  // Context hint along the bottom centre.
  const hints = {
    idle: 'Hold Space / mouse to charge your cast · 1/2/3 change spot · S sells catch',
    charging: 'Release to cast — farther water holds bigger fish!',
    waiting: 'Watch the bobber… nibbles are not the bite. Stay patient.',
    bite: 'NOW! Press Space or click!',
    reeling: 'Hold to reel · release to ease tension · land it at the dock',
    landed: 'Nice one! Press Space to keep fishing',
  };
  const hint = hints[state.phase];
  if (hint && !state.frozen) {
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(hint).width + 36;
    ctx.fillStyle = 'rgba(10,24,36,0.72)';
    ctx.beginPath(); ctx.roundRect(620 - w / 2, 442, w, 30, 10); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hint, 620, 458);
    ctx.textAlign = 'left';
  }
  if (state.toast && state.time < state.toast.until) {
    ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(state.toast.text).width + 40;
    ctx.fillStyle = 'rgba(10,24,36,0.85)';
    ctx.beginPath(); ctx.roundRect(620 - w / 2, 404, w, 34, 11); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.toast.text, 620, 422);
    ctx.textAlign = 'left';
  }
}

if (shotName) applyShotScene(state, shotName);
render();

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!state.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
