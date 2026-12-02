// Sprout Valley — the garden's state and rules. No drawing here: this file
// only knows plots, seeds, coins, days and seasons, so the rules can be
// played forward by hand, by the autopilot and by the screenshot scenes.

import {
  BEDS, CROPS, GOAL_COINS, GOAL_DAY, MOISTURE_MAX, SEASON_DAYS, SEASONS,
  START_COINS, WEATHER, WEED_CHANCE, WEED_MAX,
} from './config.js';
import { makeRng } from './random.js';

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

export function cropById(id) { return CROPS.find((c) => c.id === id); }

/** Nights of watering a crop needs to ripen; in-season crops ripen one sooner. */
export function nightsToRipe(crop, seasonId) {
  return Math.max(1, crop.days - (crop.season === seasonId ? 1 : 0));
}

/** Coins a ripe crop sells for; in-season crops pay double. */
export function sellPrice(crop, seasonId) {
  return crop.sell * (crop.season === seasonId ? 2 : 1);
}

/** A fresh garden: empty beds, a starter purse and a few seeds to begin with. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < BEDS.rows * BEDS.cols; i += 1) {
    plots.push({ crop: null, stage: 0, growth: 0, moisture: 0, weed: false });
  }
  return {
    rng,
    seed,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    weather: 'sunny',
    plots,
    seeds: { carrot: 3, lettuce: 2, tomato: 1, sunflower: 0, pumpkin: 0 },
    basket: { carrot: 0, lettuce: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    tool: TOOL_SEED,
    selectedCrop: 'carrot',
    goalReached: false,
    won: false,
    banner: false,
    log: [],
  };
}

/** The season today: 0 Spring, 1 Summer, 2 Autumn, 3 Winter, then Spring again. */
export function seasonIndex(world) {
  return Math.floor((world.day - 1) / SEASON_DAYS) % SEASONS.length;
}

export function seasonOf(world) { return SEASONS[seasonIndex(world)]; }

/** Day inside the current season, 1-based. */
export function dayInSeason(world) { return ((world.day - 1) % SEASON_DAYS) + 1; }

/** The crop the season rewards: faster growth and double price. */
export function seasonStar(world) {
  const star = seasonOf(world).star;
  return star ? cropById(star) : null;
}

/** What the world remembers saying: the newest line goes first. */
function say(world, text) {
  world.log.unshift(text);
  if (world.log.length > 3) world.log.length = 3;
}

function emptyPlotCount(world) {
  return world.plots.filter((p) => p.crop === null && !p.weed).length;
}

function ripePlotCount(world) {
  return world.plots.filter((p) => p.crop !== null && p.stage === 3).length;
}

/** Buy one seed of a crop. Returns true when the purse covered it. */
export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (world.coins < crop.seedCost) {
    say(world, `Not enough coins for ${crop.name} seeds — ${crop.seedCost}c needed.`);
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  world.selectedCrop = cropId;
  return true;
}

/** Plant the selected seed in a plot. Returns true when a seed went in. */
export function plantSeed(world, index) {
  const plot = world.plots[index];
  const crop = cropById(world.selectedCrop);
  if (!plot || plot.crop !== null || plot.weed) return false;
  if (!crop || world.seeds[crop.id] <= 0) {
    say(world, `No ${crop ? crop.name : 'seed'} seeds left — buy more in the shop.`);
    return false;
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.growth = 0;
  world.planted += 1;
  say(world, `Planted ${crop.name} ${crop.icon} — keep it watered!`);
  return true;
}

/** Water a plot: moisture rises by one, to the cap. */
export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.crop === null) return false;
  if (plot.moisture >= MOISTURE_MAX) return false;
  plot.moisture += 1;
  world.watered += 1;
  return true;
}

/** Pick a ripe crop into the basket. Returns the crop or null. */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.crop === null || plot.stage !== 3) return false;
  const crop = cropById(plot.crop);
  world.basket[crop.id] += 1;
  world.harvested += 1;
  plot.crop = null;
  plot.stage = 0;
  plot.growth = 0;
  plot.moisture = 0;
  say(world, `Harvested a ${crop.name} ${crop.icon} — nice and ripe!`);
  return crop;
}

/** Dig a weed out of a plot. */
export function clearWeed(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  say(world, 'Weed cleared — the bed breathes again.');
  return true;
}

/** Coins sitting in the basket if everything in it were sold now. */
export function basketValue(world) {
  const seasonId = seasonOf(world).id;
  return CROPS.reduce((sum, c) => sum + world.basket[c.id] * sellPrice(c, seasonId), 0);
}

/** Sell the whole basket. Returns the coins earned. */
export function sellAll(world) {
  const value = basketValue(world);
  if (value <= 0) return 0;
  for (const c of CROPS) world.basket[c.id] = 0;
  world.coins += value;
  world.earned += value;
  if (!world.goalReached && world.earned >= GOAL_COINS) {
    world.goalReached = true;
    world.won = true;
    world.banner = true;
    say(world, `🎉 Season goal reached — ${GOAL_COINS} coins earned!`);
  } else {
    say(world, `Sold the harvest for ${value} coins!`);
  }
  return value;
}

/** Roll the next morning's weather from the world's seeded roller. */
function rollWeather(world) {
  const roll = world.rng.float();
  if (roll < WEATHER.sunny.chance) return 'sunny';
  if (roll < WEATHER.sunny.chance + WEATHER.cloudy.chance) return 'cloudy';
  return 'rainy';
}

/**
 * End the day: the night passes, watered crops grow, rain soaks the beds,
 * weeds may sprout, and a new morning dawns. Returns a short overnight report.
 */
export function endDay(world) {
  const seasonId = seasonOf(world).id;
  let grown = 0;
  let ripened = 0;
  for (const plot of world.plots) {
    if (plot.crop === null) continue;
    if (plot.weed) {
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    if (plot.moisture > 0) {
      const crop = cropById(plot.crop);
      plot.growth += 1;
      plot.moisture -= 1;
      grown += 1;
      const need = nightsToRipe(crop, seasonId);
      const stage = Math.min(3, Math.floor((plot.growth / need) * 3));
      if (stage === 3 && plot.stage !== 3) ripened += 1;
      plot.stage = stage;
    }
  }
  // Weeds creep in overnight on untended plots.
  const weeds = world.plots.filter((p) => p.weed).length;
  if (weeds < WEED_MAX) {
    for (const plot of world.plots) {
      if (weeds >= WEED_MAX) break;
      if (plot.crop !== null && !plot.weed && world.rng.chance(WEED_CHANCE)) {
        plot.weed = true;
      }
    }
  }
  world.day += 1;
  world.weather = rollWeather(world);
  if (world.weather === 'rainy') {
    for (const plot of world.plots) plot.moisture = MOISTURE_MAX;
  }
  const parts = [];
  if (grown > 0) parts.push(`${grown} crop${grown === 1 ? '' : 's'} grew`);
  if (ripened > 0) parts.push(`${ripened} ripened`);
  if (world.weather === 'rainy') parts.push('rain watered every bed');
  say(world, `Day ${world.day} — ${parts.length ? parts.join(', ') : 'a quiet night'}.`);
  return { grown, ripened, weather: world.weather };
}

/** A one-line summary of the garden for the title bar and the goal check. */
export function gardenSummary(world) {
  return {
    day: world.day,
    season: seasonOf(world).id,
    dayInSeason: dayInSeason(world),
    coins: world.coins,
    earned: world.earned,
    emptyPlots: emptyPlotCount(world),
    ripePlots: ripePlotCount(world),
    goalDay: GOAL_DAY,
    goalCoins: GOAL_COINS,
    goalReached: world.goalReached,
  };
}
