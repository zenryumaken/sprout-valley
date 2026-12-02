// Sprout Valley — every tuning number and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One season lasts this many days; the year runs Spring, Summer, Autumn, Winter. */
export const SEASON_DAYS = 8;

/** Coins the garden starts with, and the season goal that ends the run in glory. */
export const START_COINS = 40;
export const GOAL_COINS = 2500;
export const GOAL_DAY = 25;

/** Garden beds: rows of plots the player plants in. */
export const BEDS = { rows: 4, cols: 6 };

/** A plot's moisture runs 0 (dry) to 2 (soaked). Watering adds 1. */
export const MOISTURE_MAX = 2;

/** Each night, a plot's chance to sprout a weed (blocked growth until shovelled). */
export const WEED_CHANCE = 0.12;
export const WEED_MAX = 3;

/** Weather rolled each morning: rain waters every plot for free. */
export const WEATHER = {
  sunny: { chance: 0.6, label: 'Sunny', icon: '☀️' },
  cloudy: { chance: 0.2, label: 'Cloudy', icon: '⛅' },
  rainy: { chance: 0.2, label: 'Rainy', icon: '🌧️' },
};

/**
 * The five crops. days = watered nights to ripen (in-season crops ripen one
 * night sooner and sell for double). Each crop is recognisable at every stage.
 */
export const CROPS = [
  {
    id: 'carrot', name: 'Carrot', icon: '🥕', seedCost: 4, days: 2, sell: 6,
    season: 'Spring', leaf: '#3f9e4d', fruit: '#e8822e',
    blurb: 'Quick and crunchy',
  },
  {
    id: 'lettuce', name: 'Lettuce', icon: '🥬', seedCost: 5, days: 2, sell: 7,
    season: 'Spring', leaf: '#7ec850', fruit: '#a8e063',
    blurb: 'Leafy and fast',
  },
  {
    id: 'tomato', name: 'Tomato', icon: '🍅', seedCost: 8, days: 3, sell: 14,
    season: 'Summer', leaf: '#2f8f3a', fruit: '#e33e2b',
    blurb: 'Sun-loving vine',
  },
  {
    id: 'sunflower', name: 'Sunflower', icon: '🌻', seedCost: 10, days: 4, sell: 20,
    season: 'Summer', leaf: '#3f9e4d', fruit: '#f6c445',
    blurb: 'Tall golden giant',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', icon: '🎃', seedCost: 12, days: 5, sell: 28,
    season: 'Autumn', leaf: '#2f8f3a', fruit: '#ef7d1a',
    blurb: 'Slow autumn prize',
  },
];

export const SEASONS = [
  { id: 'Spring', icon: '🌸', star: 'carrot', sky: '#bfe8ff', grass: '#7ec850' },
  { id: 'Summer', icon: '☀️', star: 'tomato', sky: '#aee3ff', grass: '#5fb53f' },
  { id: 'Autumn', icon: '🍂', star: 'pumpkin', sky: '#ffd9a8', grass: '#c98a3d' },
  { id: 'Winter', icon: '❄️', star: null, sky: '#dfe9f5', grass: '#9fb8a4' },
];

/** Growth stages a crop shows: 0 seed, 1 sprout, 2 growing, 3 ripe. */
export const STAGES = ['seed', 'sprout', 'growing', 'ripe'];

export const PALETTE = {
  sky: '#bfe8ff',
  grass: '#8ed081',
  grassDark: '#6db95e',
  soil: '#8a5a33',
  soilDark: '#6f4525',
  soilWet: '#5d3a1e',
  bedWood: '#a9743f',
  bedWoodDark: '#8a5c2e',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3d2b1f',
  muted: '#7a6a58',
  gold: '#f2b705',
  water: '#4db2ff',
  red: '#e5534b',
  green: '#3f9e4d',
  cream: '#fffdf5',
  shadow: 'rgba(61,43,31,0.18)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-valley.best-coins';
