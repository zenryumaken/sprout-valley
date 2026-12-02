// Sprout Valley — everything the eye sees, drawn on one canvas.
// The garden is the hero: a tidy interface frames the beds, and every
// number the player needs (coins, seeds, harvest, season) sits at the edge.

import { BEDS, CROPS, FIELD, PALETTE, SEASONS, STAGES } from './config.js';
import {
  BANNER, BOTTOM_BAR, GARDEN, LEFT_RAIL, RIGHT_RAIL, TOP_BAR, endDayRect, muteRect,
  plotRect, sellRect, shopRect, toolRect,
} from './layout.js';
import {
  TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER, basketValue, cropById,
  dayInSeason, gardenSummary, nightsToRipe, seasonIndex, seasonOf, seasonStar,
  sellPrice,
} from './world.js';
import { isMuted } from './audio.js';

// ---- particles: water drops, harvest sparkles and garden bees ----
const particles = [];
const bees = [
  { x: 300, y: 200, t: 0, speed: 0.9, hue: '#f6c445' },
  { x: 700, y: 150, t: 2.1, speed: 0.7, hue: '#ffd94d' },
  { x: 950, y: 320, t: 4.4, speed: 1.1, hue: '#f6c445' },
];

export function burst(x, y, kind) {
  const count = kind === 'water' ? 10 : 8;
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x, y, kind,
      vx: (Math.random() - 0.5) * 90,
      vy: kind === 'water' ? 60 + Math.random() * 80 : -40 - Math.random() * 70,
      life: 0.7 + Math.random() * 0.3,
      age: 0,
    });
  }
  if (particles.length > 120) particles.splice(0, particles.length - 120);
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'water' ? 160 * dt : 30 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
  for (const bee of bees) {
    bee.t += dt * bee.speed;
    bee.x = 300 + ((bee.t * 90) % 700);
    bee.y = 170 + Math.sin(bee.t * 2.2) * 46;
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '700', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${'"Trebuchet MS", "Segoe UI", system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = PALETTE.shadow;
  rr(ctx, x + 2, y + 3, w, h, 12);
  ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// ---- the top bar: title, purse, season calendar, weather and goal ----
function drawTopBar(ctx, world, time) {
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  ctx.fillStyle = PALETTE.bedWood;
  ctx.fillRect(0, TOP_BAR.h - 4, TOP_BAR.w, 4);

  text(ctx, '🌱 Sprout Valley', 18, 30, 26, PALETTE.ink, '800');
  text(ctx, `🪙 ${world.coins}`, 250, 30, 22, '#8a6d00', '800');
  text(ctx, `Day ${world.day}`, 370, 30, 20, PALETTE.ink);

  // The season calendar: four seasons, eight day-dots each, today filled.
  const calX = 470;
  const seasonIdx = seasonIndex(world);
  const inSeason = dayInSeason(world);
  SEASONS.forEach((season, si) => {
    const sx = calX + si * 118;
    const active = si === seasonIdx;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(0,0,0,0.05)';
    rr(ctx, sx, 10, 110, 36, 9);
    ctx.fill();
    if (active) { ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, `${season.icon} ${season.id}`, sx + 8, 22, 13, PALETTE.ink, '800');
    for (let d = 0; d < 8; d += 1) {
      const filled = active ? d < inSeason : si < seasonIdx;
      ctx.beginPath();
      ctx.arc(sx + 12 + d * 12, 36, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = filled ? PALETTE.green : '#d8cbb2';
      ctx.fill();
    }
  });

  // Weather today, goal progress and the mute toggle.
  const weatherIcon = { sunny: '☀️', cloudy: '⛅', rainy: '🌧️' }[world.weather];
  text(ctx, weatherIcon, 950, 30, 22, PALETTE.ink, '400', 'center');
  const summary = gardenSummary(world);
  const goalPct = Math.min(1, summary.earned / summary.goalCoins);
  text(ctx, `Goal ${summary.goalCoins}c`, 985, 20, 12, PALETTE.muted, '700');
  ctx.fillStyle = '#e5d9bd';
  rr(ctx, 985, 28, 150, 12, 6);
  ctx.fill();
  ctx.fillStyle = goalPct >= 1 ? PALETTE.green : PALETTE.gold;
  rr(ctx, 985, 28, Math.max(12, 150 * goalPct), 12, 6);
  ctx.fill();
  text(ctx, `${summary.earned}c`, 1145, 34, 12, PALETTE.ink, '800');
  const mute = muteRect();
  ctx.fillStyle = '#f0e2c0';
  rr(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  text(ctx, isMuted() ? '🔇' : '🔊', mute.x + 20, mute.y + 19, 18, PALETTE.ink, '400', 'center');
}

// ---- the left rail: seed shop and harvest basket ----
function drawLeftRail(ctx, world) {
  panel(ctx, LEFT_RAIL.x, LEFT_RAIL.y, LEFT_RAIL.w, 520);
  text(ctx, '🌱 Seed Shop', LEFT_RAIL.x + 12, 92, 17, PALETTE.ink, '800');
  text(ctx, 'click a row to plant it', LEFT_RAIL.x + 12, 110, 10, PALETTE.muted, '600');
  const star = seasonStar(world);
  CROPS.forEach((crop, i) => {
    const r = shopRect(i);
    const selected = world.selectedCrop === crop.id && world.tool === TOOL_SEED;
    const inSeason = star && star.id === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf6e3';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (selected) { ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.5; ctx.stroke(); }
    text(ctx, crop.icon, r.x + 10, r.y + 25, 26, PALETTE.ink, '400');
    text(ctx, crop.name, r.x + 46, r.y + 16, 15, PALETTE.ink, '800');
    text(ctx, `${crop.days}d · ${crop.sell}c${inSeason ? ' ×2 ⭐' : ''}`, r.x + 46, r.y + 34, 11, PALETTE.muted, '600');
    text(ctx, `🪙${crop.seedCost}`, r.x + 46, r.y + 52, 12, '#8a6d00', '800');
    const owned = world.seeds[crop.id];
    ctx.fillStyle = owned > 0 ? PALETTE.green : PALETTE.red;
    rr(ctx, r.x + r.w - 46, r.y + 10, 36, 24, 8);
    ctx.fill();
    text(ctx, `×${owned}`, r.x + r.w - 28, r.y + 23, 13, '#fff', '800', 'center');
    if (inSeason) text(ctx, '⭐', r.x + r.w - 14, r.y + 50, 14, PALETTE.ink, '400', 'center');
  });

  // The harvest basket: what is picked, what it is worth, one button to sell.
  const basketY = 494;
  text(ctx, '🧺 Harvest Basket', LEFT_RAIL.x + 12, basketY + 8, 16, PALETTE.ink, '800');
  let by = basketY + 30;
  let shown = 0;
  let hidden = 0;
  for (const crop of CROPS) {
    const count = world.basket[crop.id];
    if (count <= 0) continue;
    if (shown >= 3) { hidden += count; continue; }
    shown += 1;
    text(ctx, `${crop.icon} ${crop.name}`, LEFT_RAIL.x + 14, by, 13, PALETTE.ink, '700');
    text(ctx, `×${count} · ${count * sellPrice(crop, seasonOf(world).id)}c`, LEFT_RAIL.x + LEFT_RAIL.w - 14, by, 13, PALETTE.ink, '700', 'right');
    by += 19;
  }
  if (shown === 0) {
    text(ctx, 'Nothing picked yet —', LEFT_RAIL.x + 14, by, 12, PALETTE.muted, '600');
    text(ctx, 'harvest a ripe crop!', LEFT_RAIL.x + 14, by + 18, 12, PALETTE.muted, '600');
  } else if (hidden > 0) {
    text(ctx, `+ ${hidden} more in the basket`, LEFT_RAIL.x + 14, by, 12, PALETTE.muted, '600');
  }
  const sell = sellRect();
  const value = basketValue(world);
  ctx.fillStyle = value > 0 ? PALETTE.green : '#c9bda6';
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fill();
  text(ctx, value > 0 ? `💰 Sell all · ${value}c` : '💰 Sell all', sell.x + sell.w / 2, sell.y + 19, 15, '#fff', '800', 'center');
}

// ---- the right rail: tools, the season card and the End Day button ----
function drawRightRail(ctx, world) {
  panel(ctx, RIGHT_RAIL.x, RIGHT_RAIL.y, RIGHT_RAIL.w, 520);
  text(ctx, '🧰 Tools', RIGHT_RAIL.x + 12, 92, 17, PALETTE.ink, '800');
  const tools = [
    { id: TOOL_SEED, icon: '🌱', name: 'Plant seeds', key: '1-5' },
    { id: TOOL_WATER, icon: '🚿', name: 'Watering can', key: 'W' },
    { id: TOOL_HARVEST, icon: '🧺', name: 'Harvest', key: 'H' },
    { id: TOOL_SHOVEL, icon: '⛏️', name: 'Clear weeds', key: 'X' },
  ];
  tools.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = world.tool === tool.id;
    ctx.fillStyle = selected ? '#cfe8ff' : '#fdf6e3';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (selected) { ctx.strokeStyle = PALETTE.water; ctx.lineWidth = 2.5; ctx.stroke(); }
    text(ctx, tool.icon, r.x + 10, r.y + 28, 24, PALETTE.ink, '400');
    text(ctx, tool.name, r.x + 44, r.y + 20, 14, PALETTE.ink, '800');
    text(ctx, `key ${tool.key}`, r.x + 44, r.y + 40, 11, PALETTE.muted, '600');
  });

  // The season card: what the season rewards, and the weather ahead.
  const season = seasonOf(world);
  const star = seasonStar(world);
  const cardY = 372;
  ctx.fillStyle = '#eef7ff';
  rr(ctx, RIGHT_RAIL.x + 6, cardY, RIGHT_RAIL.w - 12, 108, 10);
  ctx.fill();
  text(ctx, `${season.icon} ${season.id} · Day ${dayInSeason(world)}/8`, RIGHT_RAIL.x + 18, cardY + 18, 14, PALETTE.ink, '800');
  if (star) {
    text(ctx, `⭐ Star crop: ${star.name}`, RIGHT_RAIL.x + 18, cardY + 44, 13, PALETTE.ink, '700');
    text(ctx, `${star.icon} grows 1 day faster`, RIGHT_RAIL.x + 18, cardY + 64, 12, PALETTE.muted, '600');
    text(ctx, `and sells for double!`, RIGHT_RAIL.x + 18, cardY + 82, 12, PALETTE.muted, '600');
  } else {
    text(ctx, '❄️ Winter rest: growth', RIGHT_RAIL.x + 18, cardY + 44, 13, PALETTE.ink, '700');
    text(ctx, 'is slow — sell what', RIGHT_RAIL.x + 18, cardY + 64, 12, PALETTE.muted, '600');
    text(ctx, 'you grew in autumn.', RIGHT_RAIL.x + 18, cardY + 82, 12, PALETTE.muted, '600');
  }

  const end = endDayRect();
  ctx.fillStyle = PALETTE.green;
  rr(ctx, end.x, end.y, end.w, end.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, end.x, end.y, end.w, 10, 12);
  ctx.fill();
  text(ctx, '🌙 End Day', end.x + end.w / 2, end.y + 22, 19, '#fff', '800', 'center');
  text(ctx, 'grow the garden overnight', end.x + end.w / 2, end.y + 42, 11, '#eaffea', '600', 'center');
}

// ---- the garden: beds, soil, plants, weeds and water ----

/** One leaf: a small ellipse rotated to an angle. */
function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A plant at one growth stage, drawn centred on (cx, cy) at scale s. */
function drawPlant(ctx, crop, stage, cx, cy, s, time) {
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 0.06;
  if (stage === 0) {
    ctx.fillStyle = '#5d3a1e';
    for (const [dx, dy] of [[-8, 2], [6, -3], [0, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.save();
    ctx.translate(cx, cy + 6 * s);
    ctx.rotate(sway);
    leaf(ctx, 0, 0, 16 * s, -0.7, crop.leaf);
    leaf(ctx, 0, 0, 16 * s, 0.7, crop.leaf);
    ctx.fillStyle = '#2f8f3a';
    ctx.fillRect(-1.5 * s, -6 * s, 3 * s, 8 * s);
    ctx.restore();
    return;
  }
  const tall = crop.id === 'sunflower' ? 1.5 : 1;
  ctx.save();
  ctx.translate(cx, cy + 8 * s);
  ctx.rotate(sway * 0.5);
  ctx.strokeStyle = '#2f8f3a';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -26 * s * tall);
  ctx.stroke();
  leaf(ctx, 0, -12 * s, 20 * s, -0.9, crop.leaf);
  leaf(ctx, 0, -18 * s, 20 * s, 0.9, crop.leaf);
  if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-9, -24, 9], [9, -24, 9], [0, -30, 10]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'sunflower') {
    const fy = -38 * s;
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 13 * s, fy + Math.sin(a) * 13 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, fy, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#6aa84f';
      ctx.beginPath();
      ctx.arc(0, fy, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    leaf(ctx, 0, -26 * s, 18 * s, -0.5, crop.leaf);
    leaf(ctx, 0, -26 * s, 18 * s, 0.5, crop.leaf);
  } else {
    if (crop.id === 'carrot') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -26 * s);
      ctx.lineTo(8 * s, -26 * s);
      ctx.lineTo(0, -8 * s);
      ctx.closePath();
      ctx.fill();
      leaf(ctx, 0, -28 * s, 16 * s, -0.6, crop.leaf);
      leaf(ctx, 0, -28 * s, 16 * s, 0.6, crop.leaf);
    } else if (crop.id === 'tomato') {
      for (const [dx, dy] of [[-9, -28], [9, -32], [0, -22]]) {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 7.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc((dx - 2.5) * s, (dy - 2.5) * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -20 * s, 16 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c85f0e';
      ctx.lineWidth = 1.5 * s;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, -20 * s, 4 * s, 11 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** One garden plot: soil, moisture, plant, weed and the ripe glow. */
function drawPlot(ctx, world, index, time) {
  const row = Math.floor(index / BEDS.cols);
  const col = index % BEDS.cols;
  const r = plotRect(row, col);
  const plot = world.plots[index];

  ctx.fillStyle = PALETTE.bedWood;
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
  ctx.fill();
  const wet = plot.moisture > 0;
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soil;
  rr(ctx, r.x, r.y, r.w, r.h, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (plot.crop !== null) {
    const crop = cropById(plot.crop);
    drawPlant(ctx, crop, plot.stage, r.x + r.w / 2, r.y + r.h / 2 + 6, 1.45, time);
    if (plot.stage === 3) {
      const pulse = 0.5 + Math.sin(time * 3 + index) * 0.2;
      ctx.strokeStyle = `rgba(242,183,5,${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
      text(ctx, '✨', r.x + r.w - 16, r.y + 16, 15, '#fff', '400', 'center');
    }
  }
  if (plot.weed) {
    ctx.strokeStyle = '#1e5c24';
    ctx.lineWidth = 3;
    for (const [dx, h, a] of [[-10, 22, -0.4], [0, 28, 0], [10, 20, 0.4]]) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 12);
      ctx.lineTo(r.x + r.w / 2 + dx + a * 18, r.y + r.h - 12 - h);
      ctx.stroke();
    }
    text(ctx, '🌿', r.x + r.w / 2, r.y + r.h - 34, 18, '#fff', '400', 'center');
  }
  if (wet) {
    for (let i = 0; i < plot.moisture; i += 1) {
      text(ctx, '💧', r.x + 14 + i * 16, r.y + 14, 12, '#fff', '400', 'center');
    }
  }
  if (plot.crop !== null && plot.stage < 3) {
    const crop = cropById(plot.crop);
    const need = nightsToRipe(crop, seasonOf(world).id);
    const left = Math.max(0, need - plot.growth);
    text(ctx, `${left}d`, r.x + r.w - 12, r.y + 14, 11, '#ffe9a8', '800', 'right');
  }
}

function drawGarden(ctx, world, time) {
  ctx.fillStyle = '#a8dc8e';
  rr(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 16);
  ctx.fill();
  // Soft grass tufts between the beds.
  ctx.fillStyle = 'rgba(93,168,74,0.5)';
  for (let i = 0; i < 14; i += 1) {
    const gx = GARDEN.x + ((i * 137) % GARDEN.w);
    const gy = GARDEN.y + ((i * 89) % GARDEN.h);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 4, gy - 8);
    ctx.lineTo(gx + 8, gy);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, time);
  // Bees drift over the beds.
  for (const bee of bees) {
    ctx.fillStyle = bee.hue;
    ctx.beginPath();
    ctx.ellipse(bee.x, bee.y, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(61,43,31,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bee.x - 1, bee.y - 3);
    ctx.lineTo(bee.x - 1, bee.y + 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(bee.x - 2, bee.y - 5, 3.5, 2.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Water drops and sparkles from recent actions.
  for (const p of particles) {
    const alpha = 1 - p.age / p.life;
    if (p.kind === 'water') {
      ctx.fillStyle = `rgba(77,178,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(242,183,5,${alpha})`;
      text(ctx, '✦', p.x, p.y, 12, `rgba(242,183,5,${alpha})`, '400', 'center');
    }
  }
}

// ---- the watering can in hand, and the bottom bar ----
function drawCursor(ctx, world, pointer, time) {
  if (!pointer.insideCanvas) return;
  const { x, y } = pointer;
  ctx.save();
  ctx.translate(x, y);
  if (world.tool === TOOL_WATER) {
    ctx.rotate(-0.15);
    ctx.fillStyle = '#5aa9e6';
    rr(ctx, -16, -12, 30, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#3d7ab8';
    ctx.fillRect(12, -8, 16, 5);
    ctx.beginPath();
    ctx.moveTo(26, -8);
    ctx.lineTo(34, 2);
    ctx.lineTo(28, 4);
    ctx.lineTo(24, -3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3d7ab8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-20, -2, 8, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    const drip = (time * 2) % 1;
    ctx.fillStyle = 'rgba(77,178,255,0.85)';
    ctx.beginPath();
    ctx.arc(31, 6 + drip * 14, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(35, 10 + ((drip + 0.5) % 1) * 12, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.tool === TOOL_SEED) {
    const crop = cropById(world.selectedCrop);
    text(ctx, crop ? crop.icon : '🌱', 0, 0, 26, '#fff', '400', 'center');
  } else if (world.tool === TOOL_HARVEST) {
    text(ctx, '🧺', 0, 0, 26, '#fff', '400', 'center');
  } else {
    text(ctx, '⛏️', 0, 0, 26, '#fff', '400', 'center');
  }
  ctx.restore();
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = '#fff3d6';
  rr(ctx, BOTTOM_BAR.x, BOTTOM_BAR.y, BOTTOM_BAR.w, BOTTOM_BAR.h, 10);
  ctx.fill();
  const hint = '1-5 pick a seed · B buy seed · W water · H harvest · X shovel · Space end day · M sound';
  text(ctx, hint, BOTTOM_BAR.x + 14, BOTTOM_BAR.y + 15, 12, PALETTE.muted, '600');
  const last = world.log[0] ?? 'Welcome to Sprout Valley — plant your first seeds!';
  text(ctx, last, BOTTOM_BAR.x + 14, BOTTOM_BAR.y + 34, 13, PALETTE.ink, '700');
  const summary = gardenSummary(world);
  const ripe = summary.ripePlots;
  text(ctx, ripe > 0 ? `✨ ${ripe} crop${ripe === 1 ? '' : 's'} ready to harvest!` : `🌱 ${summary.emptyPlots} empty plots`, BOTTOM_BAR.x + BOTTOM_BAR.w - 14, BOTTOM_BAR.y + 24, 13, ripe > 0 ? '#b8860b' : PALETTE.muted, '800', 'right');
}

/** The night overlay while a day ends: the garden sleeps under the moon. */
function drawNight(ctx, alpha, day) {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(16,24,64,${alpha * 0.82})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = `rgba(255,244,200,${alpha})`;
  ctx.beginPath();
  ctx.arc(FIELD.width / 2, 240, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(16,24,64,${alpha * 0.5})`;
  ctx.beginPath();
  ctx.arc(FIELD.width / 2 - 18, 228, 40, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `Day ${day} dawns…`, FIELD.width / 2, 330, 34, `rgba(255,253,245,${alpha})`, '800', 'center');
  text(ctx, 'the garden grows while you sleep', FIELD.width / 2, 368, 17, `rgba(255,253,245,${alpha * 0.85})`, '600', 'center');
}

/**
 * Draw one frame. `view` carries the live pointer, the clock and the night
 * transition (0 = day, 1 = full night). Called 60 times a second.
 */
export function render(ctx, world, view, dt) {
  stepParticles(dt);
  const time = view.time;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = seasonOf(world).sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A soft sun in the corner and a few drifting clouds.
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(1180, 90, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 6 + i * 420) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(cx, 44 + i * 22, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, TOP_BAR.h, FIELD.width, FIELD.height - TOP_BAR.h);
  drawTopBar(ctx, world, time);
  drawLeftRail(ctx, world);
  drawGarden(ctx, world, time);
  drawRightRail(ctx, world);
  drawBottomBar(ctx, world);
  drawCursor(ctx, world, view.pointer, time);
  drawNight(ctx, view.night, world.day);
  if (world.banner) {
    ctx.fillStyle = 'rgba(255,248,231,0.94)';
    rr(ctx, BANNER.x, BANNER.y, BANNER.w, BANNER.h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '🎉 Season Goal Reached!', BANNER.x + BANNER.w / 2, BANNER.y + 42, 28, PALETTE.ink, '800', 'center');
    text(ctx, `${gardenSummary(world).earned} coins earned — keep growing,`, BANNER.x + BANNER.w / 2, BANNER.y + 84, 16, PALETTE.muted, '600', 'center');
    text(ctx, 'or start a new season from the menu. (click to close)', BANNER.x + BANNER.w / 2, BANNER.y + 110, 16, PALETTE.muted, '600', 'center');
  }
}
