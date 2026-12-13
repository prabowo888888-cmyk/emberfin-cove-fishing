// Casting and the fight: how far a charged cast flies, how a hooked fish
// surges against the line, when tension snaps it, and the splash
// particles that sell every landing and leap.

import { SURFACE_Y } from './scene-render.js';

export const LANDING_X = 348; // where a reeled-in fish reaches the dock

// Power 0..1 plus rod level decides where the bobber lands. The sweet
// water (bigger, rarer fish) sits far out, so rod upgrades matter.
export function castTargetX(power, rodLevel) {
  const minX = 430;
  const maxX = 800 + rodLevel * 105; // 800 → 905 → 1010 → 1115
  return minX + (maxX - minX) * Math.pow(power, 0.85);
}

export function safeTensionMax(lineLevel) {
  return 0.6 + lineLevel * 0.1; // stronger line, wider green zone
}

export function startFight(species, catchInfo, bobberX) {
  return {
    species,
    kg: catchInfo.kg,
    coins: catchInfo.coins,
    dist: Math.max(140, bobberX - LANDING_X),
    startDist: Math.max(140, bobberX - LANDING_X),
    tension: 0.32,
    stamina: 1,
    surgeTimer: 1.1,
    surging: 0,
    overTensionTime: 0,
    jumpTimer: 2.2,
    jumpPhase: -1, // -1 underwater, 0..1 through a leap
    fishY: SURFACE_Y + 46,
  };
}

// Advance the fight one tick. Returns 'landed' | 'snapped' | 'escaped' | null.
export function stepFight(fight, holding, dt, lineLevel, rand) {
  const safe = safeTensionMax(lineLevel);
  // The fish alternates between resting and surging away; surges weaken
  // as its stamina drains while you keep tension in the green.
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    if (fight.surging > 0) {
      fight.surging = 0;
      fight.surgeTimer = 1.2 + rand() * 1.6;
    } else {
      fight.surging = (0.8 + rand() * 0.9) * fight.species.fight;
      fight.surgeTimer = 0.9 + rand() * 0.8;
    }
  }
  const pull = fight.surging * (0.35 + fight.stamina * 0.65);

  if (holding) {
    fight.tension += dt * (0.3 + pull * 0.34) * (1 - lineLevel * 0.12);
    if (fight.tension <= safe + 0.12) {
      fight.dist -= dt * (118 - fight.species.fight * 16);
      fight.stamina = Math.max(0, fight.stamina - dt * 0.055);
    } else {
      fight.dist -= dt * 26; // grinding against a hot line gains little
    }
  } else {
    fight.tension -= dt * 0.62;
    fight.dist += dt * (10 + pull * 52);
    fight.stamina = Math.min(1, fight.stamina + dt * 0.012); // resting fish recovers a touch
  }
  fight.tension = Math.max(0.04, Math.min(1.12, fight.tension));

  if (fight.tension > 1) {
    fight.overTensionTime += dt;
    if (fight.overTensionTime > 0.38) return 'snapped';
  } else {
    fight.overTensionTime = Math.max(0, fight.overTensionTime - dt * 2);
  }
  if (fight.dist <= 0) return 'landed';
  if (fight.dist > fight.startDist + 260) return 'escaped';

  // Leaps: a tired or surging fish breaks the surface, shaking the line.
  fight.jumpTimer -= dt;
  if (fight.jumpPhase < 0 && fight.jumpTimer <= 0 && fight.dist > 90) {
    fight.jumpPhase = 0;
    fight.jumpTimer = 2.4 + rand() * 2.6;
  }
  if (fight.jumpPhase >= 0) {
    fight.jumpPhase += dt / 0.85;
    if (fight.jumpPhase >= 1) fight.jumpPhase = -1;
  }
  const leap = fight.jumpPhase >= 0 ? Math.sin(fight.jumpPhase * Math.PI) : 0;
  fight.fishY = SURFACE_Y + 46 - leap * 118;
  fight.leap = leap;
  return null;
}

export function fightFishX(fight) {
  return LANDING_X + fight.dist;
}

// --- Splash particles and expanding rings ---------------------------------

export function makeParticles() {
  return { droplets: [], rings: [] };
}

export function spawnSplash(particles, x, y, strength, rand) {
  const count = Math.round(10 + strength * 26);
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (rand() - 0.5) * 1.5;
    const speed = 60 + rand() * 190 * strength;
    particles.droplets.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + rand() * 0.4,
      size: 1.6 + rand() * 3.2,
    });
  }
  particles.rings.push({ x, y: y + 3, radius: 6, alpha: 0.75, speed: 66 + strength * 70 });
  particles.rings.push({ x, y: y + 5, radius: 2, alpha: 0.5, speed: 40 + strength * 46 });
}

export function stepParticles(particles, dt) {
  for (const d of particles.droplets) {
    d.life -= dt;
    d.vy += 620 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  particles.droplets = particles.droplets.filter((d) => d.life > 0);
  for (const r of particles.rings) {
    r.radius += r.speed * dt;
    r.alpha -= dt * 0.85;
  }
  particles.rings = particles.rings.filter((r) => r.alpha > 0.02);
}

export function drawParticles(ctx, particles) {
  for (const r of particles.rings) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (const d of particles.droplets) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
}
