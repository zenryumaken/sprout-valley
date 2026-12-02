// Sprout Valley — the screenshot scenes behind ?shot=start|play|harvest|season.
// Each one plays the real rules forward from a fresh world for a fixed
// number of days, steered by a simple autopilot (harvest what is ripe,
// plant the season's star and a spread of the rest, water everything, sell
// when the basket fills), so the frame is what a real garden looks like and
// the same seed always gives the same frame. The pointer is left holding
// the watering can over a thirsty plot, as a player would.

import { BEDS, CROPS } from './config.js';
import { plotRect } from './layout.js';
import {
  TOOL_WATER, buySeed, cropById, endDay, harvestPlot, plantSeed, sellAll,
  waterPlot,
} from './world.js';

/** The autopilot's day: harvest, plant, water, sell, then sleep. */
export function autoDay(world) {
  // Pick everything ripe first.
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop !== null && plot.stage === 3) harvestPlot(world, i);
  }
  // Sell when the basket is worth carrying to market.
  const basketCount = CROPS.reduce((n, c) => n + world.basket[c.id], 0);
  if (basketCount >= 3) sellAll(world);
  // Keep seeds on hand: buy the cheap ones first, then the slow prizes.
  for (const crop of CROPS) {
    while (world.seeds[crop.id] < 2 && world.coins >= crop.seedCost) {
      buySeed(world, crop.id);
    }
  }
  // Plant the empty beds: the season's star first, then a spread of the rest.
  const order = [...CROPS].sort((a, b) => {
    const seasonStar = world.day <= 8 ? 'carrot' : world.day <= 16 ? 'tomato' : 'pumpkin';
    return (a.id === seasonStar ? 0 : 1) - (b.id === seasonStar ? 0 : 1);
  });
  // Plots are picked in a seeded-shuffled order, so the garden fills out
  // evenly across all four beds instead of one row at a time.
  const empty = [];
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop === null && !plot.weed) empty.push(i);
  }
  for (let i = empty.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng.float() * (i + 1));
    [empty[i], empty[j]] = [empty[j], empty[i]];
  }
  let planted = 0;
  for (const i of empty) {
    if (planted >= 10) break;
    const crop = order[planted % order.length];
    if (world.seeds[crop.id] <= 0) continue;
    world.selectedCrop = crop.id;
    if (plantSeed(world, i)) planted += 1;
  }
  // Water every planted plot that is still thirsty.
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop !== null && plot.moisture === 0) waterPlot(world, i);
  }
  // Stock up a few seeds for tomorrow, so the shop never sits empty.
  for (const crop of CROPS) {
    if (world.seeds[crop.id] < 1 && world.coins >= crop.seedCost) buySeed(world, crop.id);
  }
  endDay(world);
}

/**
 * Set `world` to the named scene and park the pointer (the watering can in
 * hand) over a plot. Any other name is the start scene.
 */
export function stageShot(name, world, pointer) {
  const days = { start: 4, play: 7, harvest: 10, season: 13 }[name] ?? 4;
  for (let d = 0; d < days; d += 1) autoDay(world);
  // Pick a few ripe crops into the basket (unsold) so the harvest
  // inventory shows in the frame — but always leave at least two ripe
  // crops standing in the beds, so every stage of growth stays visible.
  const ripeNow = world.plots.filter((p) => p.crop !== null && p.stage === 3).length;
  const toPick = Math.min(3, Math.max(0, ripeNow - 2));
  let picked = 0;
  for (let i = 0; i < world.plots.length && picked < toPick; i += 1) {
    const plot = world.plots[i];
    if (plot.crop !== null && plot.stage === 3 && harvestPlot(world, i)) picked += 1;
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop !== null && plot.moisture === 0) waterPlot(world, i);
  }
  world.banner = false;
  world.tool = TOOL_WATER;
  // The can hovers over the first thirsty-looking bed, droplets and all.
  let target = 7;
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop !== null) { target = i; break; }
  }
  const row = Math.floor(target / BEDS.cols);
  const col = target % BEDS.cols;
  const r = plotRect(row, col);
  pointer.x = r.x + r.w * 0.62;
  pointer.y = r.y + r.h * 0.42;
  pointer.insideCanvas = true;
  return { day: world.day };
}

/** The four shots the entry hands in, in dossier order (cover first). */
export const SHOT_LIST = [
  { name: '1-start.jpg', query: '?shot=start&seed=1' },
  { name: '2-play.jpg', query: '?shot=play&seed=1' },
  { name: '3-harvest.jpg', query: '?shot=harvest&seed=1' },
  { name: '4-season.jpg', query: '?shot=season&seed=1' },
];
