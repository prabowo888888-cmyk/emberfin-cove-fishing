// The cove's fish: who they are, where they feed, when they bite, and how
// each one is drawn. Every species has its own silhouette so a catch reads
// at a glance, even as a shadow under the surface.

// spots: which of the three fishing spots the species visits
// hours: [firstHour, lastHour] when it actively feeds (24h clock, wraps ok)
// rarity: relative weight before lure bonuses; fight: stamina multiplier
export const SPECIES = [
  { id: 'perch', name: 'Sunny Perch', spots: ['dock', 'reeds'], hours: [6, 19],
    rarity: 34, fight: 0.7, minKg: 0.2, maxKg: 1.1, coinsPerKg: 14,
    body: '#d9a441', belly: '#f4e3b2', fin: '#c96f2e', mark: '#7a5a1e', shape: 'deep' },
  { id: 'trout', name: 'Rainbow Trout', spots: ['dock', 'channel'], hours: [5, 11],
    rarity: 22, fight: 1.0, minKg: 0.4, maxKg: 2.4, coinsPerKg: 26,
    body: '#7fa3a8', belly: '#e8e4d2', fin: '#5d7f86', mark: '#d96f8e', shape: 'sleek' },
  { id: 'catfish', name: 'Mud Catfish', spots: ['reeds', 'channel'], hours: [17, 23],
    rarity: 18, fight: 1.35, minKg: 0.8, maxKg: 4.5, coinsPerKg: 18,
    body: '#5b5a6e', belly: '#9a97a8', fin: '#43424f', mark: '#33323d', shape: 'cat' },
  { id: 'koi', name: 'Painted Koi', spots: ['reeds'], hours: [8, 18],
    rarity: 10, fight: 0.85, minKg: 0.5, maxKg: 2.8, coinsPerKg: 44,
    body: '#f2ede2', belly: '#ffffff', fin: '#e8b04b', mark: '#d95f33', shape: 'koi' },
  { id: 'pike', name: 'Reed Pike', spots: ['reeds', 'channel'], hours: [6, 10],
    rarity: 9, fight: 1.5, minKg: 1.0, maxKg: 5.2, coinsPerKg: 34,
    body: '#5f7a45', belly: '#cfd6a4', fin: '#48603a', mark: '#e6e2b8', shape: 'long' },
  { id: 'emberfin', name: 'Golden Emberfin', spots: ['channel', 'dock'], hours: [18, 22],
    rarity: 3, fight: 1.9, minKg: 0.6, maxKg: 2.0, coinsPerKg: 160,
    body: '#f5b921', belly: '#ffe9a8', fin: '#e86a17', mark: '#fff3c4', shape: 'ember' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

function hourInWindow(hour, [first, last]) {
  return first <= last ? hour >= first && hour <= last : hour >= first || hour <= last;
}

// Pick which species takes the bait: spot and time of day gate the pool,
// cast distance favours heavier fish, and a better lure lifts the rare ones.
export function rollSpecies(spotId, hour, castFraction, lureLevel, rand) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId));
  const weighted = pool.map((s) => {
    let w = s.rarity;
    if (!hourInWindow(hour, s.hours)) w *= 0.12; // off-hours fish rarely feed
    if (s.rarity <= 10) w *= 1 + lureLevel * 0.9 + castFraction * 0.8;
    if (s.fight > 1.2) w *= 0.6 + castFraction * 0.9; // big fighters live farther out
    return { s, w };
  });
  let total = weighted.reduce((sum, e) => sum + e.w, 0);
  let pick = rand() * total;
  for (const e of weighted) { pick -= e.w; if (pick <= 0) return e.s; }
  return weighted[weighted.length - 1].s;
}

export function rollCatch(species, castFraction, rand) {
  const sizeBias = 0.25 + castFraction * 0.55; // longer casts meet older fish
  const t = Math.min(1, Math.pow(rand(), 1.6) * 0.7 + sizeBias * rand());
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg * (0.9 + rand() * 0.3)));
  return { kg: Math.round(kg * 10) / 10, coins };
}

// Draw one fish centred at (x, y), `length` px nose-to-tail, facing `dir`
// (+1 right, -1 left). `tailBeat` is a phase in radians for the tail sway.
// `silhouette` renders the flat shadow seen through the water.
export function drawFish(ctx, species, x, y, length, dir, tailBeat, opts = {}) {
  const { silhouette = false, alpha = 1, glow = false } = opts;
  const L = length, H = L * (species.shape === 'deep' ? 0.46 : species.shape === 'long' ? 0.24 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (glow && !silhouette) { ctx.shadowColor = 'rgba(255,170,40,0.95)'; ctx.shadowBlur = 26; }
  const body = silhouette ? 'rgba(16,38,52,0.85)' : species.body;
  const belly = silhouette ? body : species.belly;
  const fin = silhouette ? body : species.fin;
  const sway = Math.sin(tailBeat) * L * 0.06;

  // Tail fin, forked, sweeping with the beat.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.58, -H * 0.62 + sway, -L * 0.62, -H * 0.78 + sway);
  ctx.quadraticCurveTo(-L * 0.5, sway * 0.6, -L * 0.62, H * 0.78 + sway);
  ctx.quadraticCurveTo(-L * 0.58, H * 0.62 + sway, -L * 0.38, 0);
  ctx.fill();

  // Body: nose at +L/2. Pike get a long duck-bill snout, catfish a blunt
  // wide head, perch a tall humped back.
  const noseX = species.shape === 'long' ? L * 0.56 : L * 0.5;
  const headW = species.shape === 'cat' ? H * 0.52 : H * 0.34;
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.72, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(noseX, species.shape === 'long' ? H * 0.04 : 0);
  ctx.quadraticCurveTo(L * 0.28, -headW - H * 0.16, L * 0.02, -H * 0.5);
  ctx.quadraticCurveTo(-L * 0.3, -H * 0.42, -L * 0.42, -H * 0.1);
  ctx.lineTo(-L * 0.42, H * 0.1);
  ctx.quadraticCurveTo(-L * 0.3, H * 0.42, L * 0.02, H * 0.5);
  ctx.quadraticCurveTo(L * 0.3, headW + H * 0.14, noseX, species.shape === 'long' ? H * 0.12 : 0);
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    if (species.id === 'perch') { // bold vertical bars
      ctx.fillStyle = species.mark; ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 5; i++) {
        const bx = L * 0.3 - i * L * 0.15;
        ctx.beginPath(); ctx.ellipse(bx, 0, L * 0.035, H * 0.55, 0.18, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.id === 'trout') { // pink lateral stripe + speckles
      ctx.fillStyle = species.mark; ctx.globalAlpha = alpha * 0.75;
      ctx.fillRect(-L * 0.42, -H * 0.09, L * 0.9, H * 0.2);
      ctx.fillStyle = '#33555c';
      for (let i = 0; i < 26; i++) {
        const sx = -L * 0.4 + ((i * 37) % 80) / 80 * L * 0.85;
        const sy = -H * 0.42 + ((i * 53) % 60) / 60 * H * 0.7;
        ctx.beginPath(); ctx.arc(sx, sy, L * 0.012 + 1, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.id === 'koi') { // painted orange patches
      ctx.fillStyle = species.mark; ctx.globalAlpha = alpha * 0.9;
      const patches = [[0.34, -0.18, 0.13], [0.05, 0.16, 0.16], [-0.22, -0.14, 0.12], [-0.05, -0.34, 0.09]];
      for (const [px, py, pr] of patches) {
        ctx.beginPath(); ctx.ellipse(px * L, py * H, pr * L, pr * H * 1.5, 0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.id === 'pike') { // pale bean spots on green
      ctx.fillStyle = species.mark; ctx.globalAlpha = alpha * 0.8;
      for (let i = 0; i < 18; i++) {
        const sx = -L * 0.38 + ((i * 41) % 78) / 78 * L * 0.8;
        const sy = -H * 0.36 + ((i * 29) % 64) / 64 * H * 0.72;
        ctx.beginPath(); ctx.ellipse(sx, sy, L * 0.028, H * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.id === 'emberfin') { // scale shimmer arcs
      ctx.strokeStyle = species.mark; ctx.globalAlpha = alpha * 0.65; ctx.lineWidth = 1.6;
      for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(L * 0.32 - i * L * 0.11, -H * 0.28 + row * H * 0.28, L * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.globalAlpha = alpha;

    // Dorsal fin: perch wear a spiny sail, emberfin a flame crest.
    ctx.fillStyle = fin;
    ctx.beginPath();
    if (species.id === 'perch' || species.id === 'emberfin') {
      const spikes = 6;
      ctx.moveTo(L * 0.24, -H * 0.44);
      for (let i = 0; i < spikes; i++) {
        const fx = L * 0.24 - (i + 0.5) * L * 0.075;
        ctx.lineTo(fx, -H * (0.86 - i * 0.05));
        ctx.lineTo(L * 0.24 - (i + 1) * L * 0.075, -H * 0.46);
      }
    } else {
      ctx.moveTo(L * 0.16, -H * 0.46);
      ctx.quadraticCurveTo(-L * 0.05, -H * 0.85, -L * 0.24, -H * 0.4);
    }
    ctx.closePath(); ctx.fill();

    // Pectoral fin, paddling.
    ctx.save();
    ctx.translate(L * 0.18, H * 0.22);
    ctx.rotate(0.5 + Math.sin(tailBeat * 1.4) * 0.35);
    ctx.beginPath(); ctx.ellipse(L * 0.07, 0, L * 0.1, H * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Catfish whiskers.
    if (species.id === 'catfish') {
      ctx.strokeStyle = species.mark; ctx.lineWidth = Math.max(1.6, L * 0.014); ctx.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(L * 0.44, s * H * 0.08);
        ctx.quadraticCurveTo(L * 0.62, s * H * (0.3 + i * 0.22), L * 0.74, s * H * (0.34 + i * 0.3) + sway * 0.4);
        ctx.stroke();
      }
    }
    // Eye + gill curve + mouth.
    ctx.fillStyle = '#14202a';
    ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.14, Math.max(2, L * 0.028), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(L * 0.37, -H * 0.17, Math.max(0.8, L * 0.01), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,32,42,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(L * 0.3, 0, H * 0.42, -1.1, 1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(noseX - L * 0.015, H * 0.05, L * 0.03, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}
