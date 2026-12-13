// Deterministic staged moments for screenshots (?shot=cover|bite|shop|night).
// Each scene arranges the real game state — clock, spot, log, gear, a fish
// mid-fight — and freezes it, so captures show genuine gameplay rendering.

import { speciesById } from './fish-species.js';
import { startFight, spawnSplash, stepParticles } from './cast-and-reel.js';
import { SURFACE_Y } from './scene-render.js';

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function logEntry(id, kg, coins, sold) {
  return { speciesId: id, name: speciesById(id).name, kg, coins, sold };
}

function stageFight(state, speciesId, kg, coins, fishX, tension, leap) {
  const species = speciesById(speciesId);
  state.phase = 'reeling';
  state.fight = startFight(species, { kg, coins }, fishX);
  state.fight.tension = tension;
  state.fight.jumpPhase = leap > 0 ? Math.asin(Math.min(1, leap)) / Math.PI : -1;
  state.fight.leap = leap;
  state.fight.fishY = SURFACE_Y + 46 - leap * 118;
  state.holding = true;
  spawnSplash(state.particles, fishX, SURFACE_Y + 4, 1.15, state.rand);
  spawnSplash(state.particles, fishX - 46, SURFACE_Y + 6, 0.7, state.rand);
  for (let i = 0; i < 9; i++) stepParticles(state.particles, 1 / 30);
}

export function applyShotScene(state, shotName) {
  state.frozen = true;
  state.time = 14.25;
  if (shotName === 'cover') {
    // Golden hour, a big pike leaping on a taut line, full log and shop.
    state.hour = 18.55;
    state.spotIndex = 0;
    state.caughtCount = 7;
    state.coins = 132;
    state.gear = { rod: 1, line: 1, lure: 0 };
    state.log = [
      logEntry('perch', 0.8, 11, true),
      logEntry('trout', 1.6, 42, true),
      logEntry('perch', 0.5, 7, false),
      logEntry('koi', 1.9, 84, false),
      logEntry('catfish', 2.7, 49, false),
    ];
    stageFight(state, 'pike', 3.8, 129, 706, 0.72, 0.92);
  } else if (shotName === 'bite') {
    // Morning in the reed beds: bobber plunging, fish at the bait.
    state.hour = 7.6;
    state.spotIndex = 1;
    state.caughtCount = 2;
    state.coins = 24;
    state.gear = { rod: 0, line: 0, lure: 0 };
    state.log = [logEntry('perch', 0.6, 8, true), logEntry('perch', 0.9, 13, false)];
    state.phase = 'bite';
    state.bobber = { x: 648, y: SURFACE_Y + 2, dip: 13 };
    state.waitingFish = { species: speciesById('koi'), x: 606, y: SURFACE_Y + 68, dir: 1 };
    state.banner = { text: 'BITE!', sub: 'Press Space or click to hook it!', color: '#ffd76a' };
    spawnSplash(state.particles, 648, SURFACE_Y + 2, 0.85, state.rand);
    for (let i = 0; i < 6; i++) stepParticles(state.particles, 1 / 30);
  } else if (shotName === 'shop') {
    // Dusk bookkeeping: a full creel, coins to spend, calm bobber out.
    state.hour = 19.25;
    state.spotIndex = 0;
    state.caughtCount = 9;
    state.coins = 214;
    state.gear = { rod: 2, line: 1, lure: 1 };
    state.log = [
      logEntry('trout', 2.1, 55, true),
      logEntry('perch', 1.0, 14, true),
      logEntry('koi', 2.4, 106, false),
      logEntry('pike', 3.1, 105, false),
      logEntry('catfish', 3.6, 65, false),
    ];
    state.phase = 'waiting';
    state.bobber = { x: 626, y: SURFACE_Y, dip: 2 };
    state.waitingFish = { species: speciesById('perch'), x: 540, y: SURFACE_Y + 74, dir: 1 };
    state.banner = { text: "Day's haul", sub: 'Sell the catch, upgrade your gear', color: '#ffd76a' };
    state.particles.rings.push(
      { x: 626, y: SURFACE_Y + 4, radius: 34, alpha: 0.55, speed: 0 },
      { x: 626, y: SURFACE_Y + 6, radius: 62, alpha: 0.3, speed: 0 },
    );
  } else if (shotName === 'night') {
    // After dark in the deep channel: the golden emberfin on the line.
    state.hour = 21.2;
    state.spotIndex = 2;
    state.caughtCount = 11;
    state.coins = 286;
    state.gear = { rod: 2, line: 2, lure: 2 };
    state.log = [
      logEntry('catfish', 4.2, 76, true),
      logEntry('pike', 2.8, 95, true),
      logEntry('catfish', 3.4, 61, false),
      logEntry('trout', 1.8, 47, false),
      logEntry('koi', 2.2, 97, false),
    ];
    stageFight(state, 'emberfin', 1.7, 272, 688, 0.8, 0.95);
  }
}
