// Painting the cove: sky, water, dock, reeds, channel rocks and the
// angler. Colour is driven by the in-game hour so dawn, noon, golden
// hour and night each change the mood of the same little bay.

export const W = 1280;
export const H = 480;
export const SURFACE_Y = 214;
export const ANGLER_X = 232;
export const DOCK_Y = 208;

// Keyframes across the day; colours lerp between neighbours.
const DAY_KEYS = [
  { h: 5.0,  sky: ['#2c3a5e', '#7d6a8a', '#e8a37c'], water: ['#3d5a74', '#16283c'], sun: '#ffb37c', sunY: 196, dark: 0.55 },
  { h: 7.5,  sky: ['#6fb3d9', '#a8d4e6', '#f6e3b8'], water: ['#4d93ad', '#1d4a63'], sun: '#fff0b8', sunY: 120, dark: 0.08 },
  { h: 12.5, sky: ['#4fa8dd', '#93cfe9', '#dff2ee'], water: ['#3f9db8', '#17506e'], sun: '#fff7d6', sunY: 58, dark: 0 },
  { h: 16.5, sky: ['#5d9fd0', '#a5c8dd', '#f2d9a7'], water: ['#47889e', '#1b4763'], sun: '#ffe9a8', sunY: 104, dark: 0.05 },
  { h: 18.6, sky: ['#4a4a7d', '#c96f5e', '#ffb35c'], water: ['#7a6a7d', '#27354f'], sun: '#ff9d45', sunY: 188, dark: 0.28 },
  { h: 20.0, sky: ['#232a4d', '#5d4a6e', '#c96f5e'], water: ['#35496b', '#101f33'], sun: '#ff8a5c', sunY: 222, dark: 0.62 },
  { h: 21.5, sky: ['#0d1526', '#1c2a44', '#2c3a52'], water: ['#1d3249', '#08131f'], sun: '#e8eef7', sunY: 84, dark: 0.92 },
  { h: 24.0, sky: ['#0d1526', '#1c2a44', '#2c3a52'], water: ['#1d3249', '#08131f'], sun: '#e8eef7', sunY: 84, dark: 0.92 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

export function paletteForHour(hour) {
  const h = ((hour % 24) + 24) % 24;
  let a = DAY_KEYS[0], b = DAY_KEYS[DAY_KEYS.length - 1];
  for (let i = 0; i < DAY_KEYS.length - 1; i++) {
    if (h >= DAY_KEYS[i].h && h <= DAY_KEYS[i + 1].h) { a = DAY_KEYS[i]; b = DAY_KEYS[i + 1]; break; }
  }
  if (h < DAY_KEYS[0].h) { a = DAY_KEYS[DAY_KEYS.length - 1]; b = DAY_KEYS[0]; }
  const span = (b.h - a.h + 24) % 24 || 1;
  const t = Math.min(1, Math.max(0, ((h - a.h + 24) % 24) / span));
  return {
    sky: a.sky.map((c, i) => mix(c, b.sky[i], t)),
    water: a.water.map((c, i) => mix(c, b.water[i], t)),
    sun: mix(a.sun, b.sun, t),
    sunY: a.sunY + (b.sunY - a.sunY) * t,
    dark: a.dark + (b.dark - a.dark) * t,
    night: h >= 20.4 || h < 5.2,
  };
}

export const SPOTS = [
  { id: 'dock', name: 'Old Dock', depth: 0.45, blurb: 'Perch by day, trout at dawn' },
  { id: 'reeds', name: 'Reed Beds', depth: 0.3, blurb: 'Koi hide here; pike strike early' },
  { id: 'channel', name: 'Deep Channel', depth: 0.85, blurb: 'Catfish and emberfin after dark' },
];

function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawSkyAndWater(ctx, pal, spotId, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, pal.sky[0]); sky.addColorStop(0.62, pal.sky[1]); sky.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SURFACE_Y);

  if (pal.dark > 0.45) { // stars fade in with darkness
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = (pal.dark - 0.45) * 1.6 * (0.4 + seeded(i) * 0.6);
      ctx.fillRect(seeded(i + 200) * W, seeded(i + 400) * 150, 1.8, 1.8);
    }
    ctx.globalAlpha = 1;
  }

  // Sun (or moon at night) low over the far shore, right of centre.
  const sunX = 812;
  const glow = ctx.createRadialGradient(sunX, pal.sunY, 4, sunX, pal.sunY, 150);
  glow.addColorStop(0, pal.sun); glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.globalAlpha = pal.night ? 0.25 : 0.55;
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, pal.sunY - 160, 320, 320);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, pal.sunY, pal.night ? 17 : 26, 0, Math.PI * 2); ctx.fill();
  if (pal.night) { // crescent shadow
    ctx.fillStyle = pal.sky[0];
    ctx.beginPath(); ctx.arc(sunX + 9, pal.sunY - 5, 14, 0, Math.PI * 2); ctx.fill();
  }

  // Layered headlands and a pine treeline on the far shore.
  ctx.fillStyle = mix('#3d5a6e', '#101c2c', pal.dark);
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.quadraticCurveTo(240, 128, 520, 176);
  ctx.quadraticCurveTo(760, 208, 1010, 158);
  ctx.quadraticCurveTo(1170, 132, W, 168);
  ctx.lineTo(W, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#2c4a44', '#0b1723', pal.dark);
  for (let i = 0; i < 46; i++) {
    const tx = 330 + i * 21 + seeded(i + 60) * 8;
    const baseY = 196 - Math.sin(i * 0.32) * 14 - seeded(i + 90) * 8;
    const th = 20 + seeded(i + 30) * 22;
    ctx.beginPath();
    ctx.moveTo(tx, baseY - th); ctx.lineTo(tx - 7, baseY); ctx.lineTo(tx + 7, baseY);
    ctx.closePath(); ctx.fill();
  }

  // Water body: bright skin at the surface sinking to deep blue.
  const depthBoost = spotId === 'channel' ? 0.25 : spotId === 'reeds' ? -0.12 : 0;
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, pal.water[0]); water.addColorStop(1, pal.water[1]);
  ctx.fillStyle = water; ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  if (depthBoost !== 0) {
    ctx.fillStyle = depthBoost > 0 ? `rgba(4,16,30,${depthBoost})` : `rgba(190,230,200,${-depthBoost})`;
    ctx.fillRect(0, SURFACE_Y + 60, W, H - SURFACE_Y - 60);
  }

  // Sun glitter path: broken dashes under the sun, drifting with time.
  ctx.fillStyle = pal.sun;
  for (let row = 0; row < 16; row++) {
    const y = SURFACE_Y + 8 + row * 15;
    const spread = 26 + row * 13;
    for (let i = 0; i < 7; i++) {
      const wob = Math.sin(time * 1.7 + row * 2.1 + i * 1.3) * 14;
      const x = sunX + (seeded(row * 7 + i) - 0.5) * spread * 2 + wob;
      ctx.globalAlpha = (pal.night ? 0.16 : 0.34) * (1 - row / 20);
      ctx.fillRect(x, y, 14 + seeded(i + row) * 26, 2.4);
    }
  }
  ctx.globalAlpha = 1;

  // Gentle surface ripples across the whole bay.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = SURFACE_Y + 6 + seeded(i + 500) * 120;
    const x = ((seeded(i + 700) * W + time * (6 + seeded(i) * 10)) % (W + 80)) - 40;
    const len = 16 + seeded(i + 900) * 34;
    ctx.globalAlpha = 0.16 + seeded(i + 100) * 0.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Bright waterline where sky meets water.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(0, SURFACE_Y - 1, W, 2);
}

function drawReedClump(ctx, x, baseY, height, sway, dark) {
  ctx.strokeStyle = mix('#4d7a3d', '#16281f', dark);
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const ox = (i - 4) * 7;
    const h = height * (0.75 + seeded(x + i) * 0.4);
    ctx.beginPath();
    ctx.moveTo(x + ox, baseY);
    ctx.quadraticCurveTo(x + ox + sway * 0.4, baseY - h * 0.6, x + ox + sway + (i - 4) * 3, baseY - h);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = mix('#7a4a26', '#2c1e12', dark);
      ctx.beginPath();
      ctx.ellipse(x + ox + sway + (i - 4) * 3, baseY - h + 12, 3.4, 11, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWeedBed(ctx, pal, time) {
  // Swaying weed strands along the bottom give the water depth.
  ctx.strokeStyle = mix('#2e5a4a', '#0d2018', pal.dark);
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 360 + i * 36 + seeded(i + 1200) * 18;
    const h = 34 + seeded(i + 1400) * 58;
    const sway = Math.sin(time * 1.1 + i * 0.8) * 7;
    ctx.globalAlpha = 0.5 + seeded(i + 1600) * 0.4;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - h * 0.6, x + sway, H - h);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawSpotScenery(ctx, pal, spotId, time) {
  const sway = Math.sin(time * 0.9) * 5;
  drawWeedBed(ctx, pal, time);
  if (spotId === 'reeds') {
    drawReedClump(ctx, 420, SURFACE_Y + 26, 118, sway, pal.dark);
    drawReedClump(ctx, 905, SURFACE_Y + 34, 138, -sway, pal.dark);
    drawReedClump(ctx, 1180, SURFACE_Y + 22, 104, sway * 0.7, pal.dark);
    // Lily pads with one pink bloom.
    for (const [lx, ly, r] of [[560, 252, 26], [640, 282, 19], [1020, 268, 23], [760, 240, 15]]) {
      ctx.fillStyle = mix('#4d8a4a', '#1d3524', pal.dark);
      ctx.beginPath(); ctx.ellipse(lx, ly, r, r * 0.32, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(lx, ly); ctx.fill();
    }
    ctx.fillStyle = '#f2a7c3';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(560 + Math.cos(i * 1.26) * 6, 244 + Math.sin(i * 1.26) * 2.4, 6, 3.6, i * 1.26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spotId === 'channel') {
    // A striped channel buoy bobbing far out, and dark rocks near shore.
    const bobY = SURFACE_Y + Math.sin(time * 1.6) * 3;
    ctx.fillStyle = '#c94f38';
    ctx.beginPath(); ctx.moveTo(1010, bobY); ctx.lineTo(1030, bobY - 34); ctx.lineTo(1050, bobY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ede0'; ctx.fillRect(1022, bobY - 22, 16, 7);
    ctx.fillStyle = pal.dark > 0.5 ? '#ffd76a' : '#8a8f96';
    ctx.beginPath(); ctx.arc(1030, bobY - 38, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix('#4a5560', '#141e28', pal.dark);
    for (const [rx, ry, rw, rh] of [[356, 232, 74, 30], [420, 244, 52, 22], [1160, 238, 90, 34]]) {
      ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, rh / 2, 0, Math.PI, Math.PI * 2); ctx.fill();
    }
  } else {
    drawReedClump(ctx, 1216, SURFACE_Y + 20, 92, sway, pal.dark);
    // A moored rowboat resting beyond the dock.
    const bobY = SURFACE_Y + 16 + Math.sin(time * 1.3) * 2.4;
    ctx.fillStyle = mix('#8a5a36', '#33241a', pal.dark);
    ctx.beginPath();
    ctx.moveTo(1052, bobY); ctx.lineTo(1188, bobY); ctx.lineTo(1164, bobY + 24); ctx.lineTo(1076, bobY + 24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = mix('#a87444', '#42301f', pal.dark);
    ctx.fillRect(1052, bobY - 4, 136, 6);
    ctx.fillRect(1108, bobY + 2, 30, 5);
  }
}

export function drawDock(ctx, pal) {
  const wood = mix('#8a6238', '#3a2b1c', pal.dark);
  const woodDark = mix('#6d4a28', '#2c2014', pal.dark);
  // Posts sinking into the water, with soft reflections.
  ctx.fillStyle = woodDark;
  for (const px of [36, 150, 264]) {
    ctx.fillRect(px, DOCK_Y, 14, 118);
    ctx.globalAlpha = 0.25; ctx.fillRect(px - 3, SURFACE_Y + 40, 20, 70); ctx.globalAlpha = 1;
  }
  // Plank deck with gaps and grain.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? wood : mix('#96693c', '#41301e', pal.dark);
    ctx.fillRect(8 + i * 36, DOCK_Y - 8, 33, 12);
  }
  ctx.fillStyle = woodDark; ctx.fillRect(4, DOCK_Y + 4, 330, 7);
  // Tackle bucket and a lantern that glows after dusk.
  ctx.fillStyle = mix('#b8552f', '#5e2f1c', pal.dark);
  ctx.beginPath(); ctx.moveTo(158, DOCK_Y - 8); ctx.lineTo(164, DOCK_Y - 34); ctx.lineTo(192, DOCK_Y - 34); ctx.lineTo(198, DOCK_Y - 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,30,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(178, DOCK_Y - 34, 15, Math.PI, Math.PI * 2); ctx.stroke();
  const lampX = 318, lampY = DOCK_Y - 58;
  ctx.fillStyle = woodDark; ctx.fillRect(lampX - 3, DOCK_Y - 52, 6, 52);
  if (pal.dark > 0.25) {
    const halo = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 74);
    halo.addColorStop(0, 'rgba(255,196,92,0.85)'); halo.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = halo; ctx.fillRect(lampX - 76, lampY - 76, 152, 152);
  }
  ctx.fillStyle = '#2c2c34'; ctx.fillRect(lampX - 8, lampY - 12, 16, 22);
  ctx.fillStyle = pal.dark > 0.25 ? '#ffd76a' : '#cfd8dc';
  ctx.fillRect(lampX - 5, lampY - 8, 10, 14);
}

// The angler stands at ANGLER_X; `bend` (0..1) bows the rod under load and
// `pose` is 'ready' | 'casting' | 'reeling'. Returns the rod tip position.
export function drawAnglerAndRod(ctx, pal, bend, pose, time) {
  const x = ANGLER_X, feet = DOCK_Y - 8;
  const bob = pose === 'reeling' ? Math.sin(time * 9) * 1.6 : Math.sin(time * 1.8) * 1.1;
  const hipY = feet - 52 + bob, shoulderY = feet - 96 + bob;
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = mix('#3d4a5c', '#1a222e', pal.dark); ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 12, feet - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 16, feet - 6); ctx.stroke();
  ctx.fillStyle = '#26303c';
  ctx.fillRect(x - 22, feet - 7, 20, 7); ctx.fillRect(x + 8, feet - 7, 20, 7);
  // Coat with a warm scarf.
  ctx.fillStyle = mix('#c96f2e', '#6e3c1c', pal.dark);
  ctx.beginPath();
  ctx.moveTo(x - 17, hipY + 8); ctx.quadraticCurveTo(x - 19, shoulderY, x - 6, shoulderY - 6);
  ctx.lineTo(x + 14, shoulderY - 4); ctx.quadraticCurveTo(x + 20, hipY, x + 17, hipY + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#e8b04b', '#8a6420', pal.dark);
  ctx.fillRect(x - 8, shoulderY - 10, 24, 8);
  // Head and wide-brim hat.
  ctx.fillStyle = mix('#e8b48c', '#8a6a52', pal.dark);
  ctx.beginPath(); ctx.arc(x + 4, shoulderY - 24, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mix('#7a5a2e', '#40301a', pal.dark);
  ctx.beginPath(); ctx.ellipse(x + 4, shoulderY - 31, 21, 5.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 3, shoulderY - 37, 12, 8, 0, Math.PI, Math.PI * 2); ctx.fill();

  // Rod: handle in both hands, tip bowing toward the water under load.
  const handX = x + 34, handY = shoulderY + 16;
  const reach = pose === 'casting' ? 168 : 196;
  const tipX = handX + reach - bend * 58;
  const tipY = handY - (pose === 'casting' ? 128 : 104) + bend * 74;
  ctx.strokeStyle = mix('#e8b48c', '#8a6a52', pal.dark); ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x + 10, shoulderY + 8); ctx.quadraticCurveTo(x + 30, shoulderY + 22, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, shoulderY + 18); ctx.quadraticCurveTo(x + 24, shoulderY + 34, handX - 8, handY + 12); ctx.stroke();
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX - 26, handY + 16); ctx.lineTo(handX + 4, handY - 2); ctx.stroke();
  ctx.strokeStyle = mix('#7a4a26', '#3a2812', pal.dark); ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(handX + reach * 0.62, handY - 96 + bend * 26, tipX, tipY);
  ctx.stroke();
  // Reel under the handle.
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath(); ctx.arc(handX - 6, handY + 13, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6470';
  ctx.beginPath(); ctx.arc(handX - 6, handY + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  return { x: tipX, y: tipY };
}

export function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#f4ede0';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f38';
  ctx.beginPath(); ctx.arc(0, 0, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -15, 3.2, 9);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(0, -16, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawRippleRing(ctx, x, y, radius, alpha) {
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, radius, radius * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
}
