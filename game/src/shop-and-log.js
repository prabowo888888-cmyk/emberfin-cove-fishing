// The day's catch log, the tackle shop, and every HUD element: counters,
// clock, spot tabs, cast power, line tension and the landed-fish card.
// Gear bought here genuinely changes casting, tension and rarity.

export const GEAR = [
  { id: 'rod', name: 'Longer Rod', icon: '🎣', prices: [60, 140, 280],
    blurb: ['Cast farther out', 'Reach the deep fish', 'Casts to the far shore'] },
  { id: 'line', name: 'Stronger Line', icon: '🧵', prices: [50, 120, 240],
    blurb: ['Wider safe tension', 'Fights feel calmer', 'Nearly unbreakable'] },
  { id: 'lure', name: 'Shiny Lure', icon: '✨', prices: [70, 160, 320],
    blurb: ['Rare fish notice you', 'Koi come closer', 'Emberfin dreams'] },
];

export const PANEL = { x: 946, y: 46, w: 322, h: 402 };
const SELL_BTN = { x: PANEL.x + 16, y: PANEL.y + 208, w: PANEL.w - 32, h: 36 };
const GEAR_ROW_Y = PANEL.y + 282;
const GEAR_ROW_H = 40;

export function gearPrice(gearId, level) {
  const gear = GEAR.find((g) => g.id === gearId);
  return level >= gear.prices.length ? null : gear.prices[level];
}

export function panelHit(x, y) {
  if (x < PANEL.x || x > PANEL.x + PANEL.w || y < PANEL.y || y > PANEL.y + PANEL.h) return null;
  if (x >= SELL_BTN.x && x <= SELL_BTN.x + SELL_BTN.w && y >= SELL_BTN.y && y <= SELL_BTN.y + SELL_BTN.h) {
    return { type: 'sell' };
  }
  for (let i = 0; i < GEAR.length; i++) {
    const ry = GEAR_ROW_Y + i * GEAR_ROW_H;
    if (y >= ry && y <= ry + GEAR_ROW_H - 4) return { type: 'gear', id: GEAR[i].id };
  }
  return { type: 'panel' };
}

const SPOT_TABS = [0, 1, 2].map((i) => ({ x: 16 + i * 150, y: 446, w: 142, h: 28 }));
export function spotTabHit(x, y) {
  const i = SPOT_TABS.findIndex((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
  return i >= 0 ? i : null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

export function formatClock(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const phase = hour < 7 ? 'Dawn' : hour < 11 ? 'Morning' : hour < 16 ? 'Midday'
    : hour < 18.2 ? 'Afternoon' : hour < 19.6 ? 'Golden hour' : hour < 20.6 ? 'Dusk' : 'Night';
  return { text: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, phase };
}

export function drawHud(ctx, state) {
  // Top-left counters on a soft dark ribbon so they read over any sky.
  ctx.fillStyle = 'rgba(13,26,38,0.72)';
  roundRect(ctx, 12, 10, 520, 46, 12); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 27px ${FONT}`; ctx.textBaseline = 'middle';
  ctx.fillText(`🐟 Caught ${state.caughtCount}`, 26, 34);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`🪙 ${state.coins}`, 238, 34);
  const clock = formatClock(state.hour);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`🕐 ${clock.text}`, 356, 27);
  ctx.fillStyle = '#bcd9ea';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(clock.phase, 358, 46);

  // Spot tabs along the bottom-left, over the water's edge.
  const names = ['1 · Old Dock', '2 · Reed Beds', '3 · Deep Channel'];
  SPOT_TABS.forEach((tab, i) => {
    const active = state.spotIndex === i;
    ctx.fillStyle = active ? 'rgba(255,183,71,0.94)' : 'rgba(13,26,38,0.66)';
    roundRect(ctx, tab.x, tab.y, tab.w, tab.h, 9); ctx.fill();
    ctx.fillStyle = active ? '#3a2408' : '#dceef7';
    ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(names[i], tab.x + tab.w / 2, tab.y + tab.h / 2 + 1);
    ctx.textAlign = 'left';
  });
}

export function drawCatchLogAndShop(ctx, state) {
  const { x, y, w, h } = PANEL;
  ctx.fillStyle = 'rgba(10,24,36,0.9)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();

  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 21px ${FONT}`; ctx.textBaseline = 'middle';
  ctx.fillText("🧺 Today's catch log", x + 16, y + 24);

  const rows = state.log.slice(-5);
  if (rows.length === 0) {
    ctx.fillStyle = '#9fc3d8'; ctx.font = `600 16px ${FONT}`;
    ctx.fillText('Nothing yet — cast your line!', x + 16, y + 62);
  }
  rows.forEach((entry, i) => {
    const ry = y + 56 + i * 27;
    ctx.fillStyle = entry.sold ? 'rgba(160,190,205,0.75)' : '#ffffff';
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText(`${entry.sold ? '✓' : '•'} ${entry.name}`, x + 16, ry);
    ctx.fillStyle = '#ffe9a8'; ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'right';
    ctx.fillText(`${entry.kg.toFixed(1)} kg · ${entry.coins}🪙`, x + w - 16, ry);
    ctx.textAlign = 'left';
  });

  const unsoldWorth = state.log.filter((e) => !e.sold).reduce((s, e) => s + e.coins, 0);
  const dayWorth = state.log.reduce((s, e) => s + e.coins, 0);
  ctx.fillStyle = '#ffd76a'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText(`Day's worth: ${dayWorth} 🪙`, x + 16, y + 196);

  const canSell = unsoldWorth > 0;
  ctx.fillStyle = canSell ? '#e8873a' : 'rgba(120,140,155,0.5)';
  roundRect(ctx, SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 10); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(canSell ? `Sell catch  +${unsoldWorth} 🪙  (S)` : 'Catch sold ✓', x + w / 2, SELL_BTN.y + SELL_BTN.h / 2 + 1);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#ffd76a'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText('🛒 Tackle shop', x + 16, y + 266);
  GEAR.forEach((gear, i) => {
    const ry = GEAR_ROW_Y + i * GEAR_ROW_H;
    const level = state.gear[gear.id];
    const price = gearPrice(gear.id, level);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 12, ry, w - 24, GEAR_ROW_H - 4, 9); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `700 17px ${FONT}`;
    ctx.fillText(`${gear.icon} ${gear.name}`, x + 22, ry + 13);
    ctx.fillStyle = '#9fc3d8'; ctx.font = `600 13.5px ${FONT}`;
    ctx.fillText(level >= 3 ? 'Fully upgraded' : gear.blurb[level], x + 22, ry + 29);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#ffd76a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(x + w - 118 + p * 16, ry + 18, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'right';
    if (price === null) {
      ctx.fillStyle = '#8fd18a'; ctx.font = `800 16px ${FONT}`;
      ctx.fillText('MAX', x + w - 22, ry + 18);
    } else {
      ctx.fillStyle = state.coins >= price ? '#ffe9a8' : '#e08a7a';
      ctx.font = `800 17px ${FONT}`;
      ctx.fillText(`${price} 🪙`, x + w - 22, ry + 18);
    }
    ctx.textAlign = 'left';
  });
}

// Cast power: a vertical gauge beside the angler that fills while held.
export function drawPowerMeter(ctx, power) {
  const x = 356, y = 120, w = 22, h = 150;
  ctx.fillStyle = 'rgba(10,24,36,0.75)';
  roundRect(ctx, x - 5, y - 30, w + 10, h + 40, 10); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('POWER', x + w / 2, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  const fillH = h * Math.min(1, power);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7ac74f'); grad.addColorStop(0.65, '#ffd76a'); grad.addColorStop(1, '#e85d3a');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y + h - fillH, w, fillH, 6); ctx.fill();
  ctx.textAlign = 'left';
}

// Tension: horizontal bar, green safe zone widened by line upgrades,
// red danger at the top end where the line is about to snap.
export function drawTensionMeter(ctx, tension, safeMax) {
  const x = 552, y = 66, w = 368, h = 24;
  ctx.fillStyle = 'rgba(10,24,36,0.78)';
  roundRect(ctx, x - 12, y - 34, w + 24, h + 48, 12); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('LINE TENSION — hold to reel, ease off in red!', x + w / 2, y - 16);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 7); ctx.fill();
  ctx.fillStyle = 'rgba(122,199,79,0.85)';
  roundRect(ctx, x, y, w * safeMax, h, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,93,58,0.9)';
  ctx.fillRect(x + w * 0.88, y, w * 0.12, h);
  const markerX = x + w * Math.min(1, tension);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markerX, y - 5); ctx.lineTo(markerX - 8, y - 16); ctx.lineTo(markerX + 8, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(markerX - 2.5, y - 4, 5, h + 8);
  ctx.textAlign = 'left';
}

// Big centre prompt: "BITE!", "Hook it!", hints and event banners.
export function drawBanner(ctx, text, sub, color = '#ffd76a', scale = 1) {
  ctx.save();
  ctx.translate(620, 118);
  ctx.scale(scale, scale);
  ctx.font = `900 54px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(10,24,36,0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `700 21px ${FONT}`; ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 44);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

// The landed-fish card: species portrait space is drawn by the caller,
// this paints the card, name, weight and coin value.
export function drawCatchCard(ctx, entry, isRare) {
  const x = 400, y = 128, w = 440, h = 196;
  ctx.fillStyle = 'rgba(10,24,36,0.92)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = isRare ? '#ffd76a' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = isRare ? 3.5 : 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = isRare ? '#ffd76a' : '#bcd9ea';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(isRare ? '✨ RARE CATCH! ✨' : '🎉 You caught…', x + w / 2, y + 28);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 38px ${FONT}`;
  ctx.fillText(entry.name, x + w / 2, y + 128);
  ctx.fillStyle = '#ffe9a8'; ctx.font = `800 25px ${FONT}`;
  ctx.fillText(`${entry.kg.toFixed(1)} kg  ·  worth ${entry.coins} 🪙`, x + w / 2, y + 164);
  ctx.textAlign = 'left';
  return { cx: x + w / 2, cy: y + 78 };
}
