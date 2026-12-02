// Sprout Valley — mouse and keyboard. Clicks land on plots, shop rows,
// tools and buttons; keys pick seeds and tools without the mouse.
// The canvas scales to the window, so pointer positions are mapped back
// into the game's fixed 1280x720 logical space before hit-testing.

import { BEDS, CROPS, FIELD } from './config.js';
import {
  BANNER, endDayRect, inside, muteRect, plotRect, sellRect, shopRect, toolRect,
} from './layout.js';
import {
  TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER, buySeed, clearWeed,
  cropById, endDay, harvestPlot, plantSeed, sellAll, waterPlot,
} from './world.js';
import { isMuted, setMuted, sfx } from './audio.js';

const TOOL_ORDER = [TOOL_SEED, TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL];

/**
 * Wire the canvas and the keyboard to one game. `hooks` is what the game
 * loop needs back: onAction() after anything changes, onEndDay() after the
 * night passes, and a live read of the pointer for the watering-can cursor.
 */
export function attachInput(canvas, world, hooks) {
  const pointer = { x: -100, y: -100, insideCanvas: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function useToolOnPlot(index) {
    const plot = world.plots[index];
    if (!plot) return;
    if (world.tool === TOOL_SEED) {
      if (plot.weed) { sfx.error(); return; }
      if (plantSeed(world, index)) sfx.plant(); else sfx.error();
    } else if (world.tool === TOOL_WATER) {
      if (waterPlot(world, index)) sfx.water(); else sfx.error();
    } else if (world.tool === TOOL_HARVEST) {
      if (harvestPlot(world, index)) { sfx.harvest(); sfx.coin(); } else sfx.error();
    } else if (world.tool === TOOL_SHOVEL) {
      if (clearWeed(world, index)) sfx.dig(); else sfx.error();
    }
    hooks.onAction();
  }

  function clickAt(px, py) {
    if (world.banner && inside(BANNER, px, py)) {
      world.banner = false;
      hooks.onAction();
      return;
    }
    if (inside(muteRect(), px, py)) {
      setMuted(!isMuted());
      hooks.onAction();
      return;
    }
    if (inside(endDayRect(), px, py)) {
      sfx.night();
      endDay(world);
      hooks.onEndDay();
      return;
    }
    if (inside(sellRect(), px, py)) {
      if (sellAll(world) > 0) sfx.coin(); else sfx.error();
      hooks.onAction();
      return;
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(shopRect(i), px, py)) {
        const crop = CROPS[i];
        world.selectedCrop = crop.id;
        world.tool = TOOL_SEED;
        if (world.seeds[crop.id] <= 0) buySeed(world, crop.id);
        hooks.onAction();
        return;
      }
    }
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      if (inside(toolRect(i), px, py)) {
        world.tool = TOOL_ORDER[i];
        hooks.onAction();
        return;
      }
    }
    for (let row = 0; row < BEDS.rows; row += 1) {
      for (let col = 0; col < BEDS.cols; col += 1) {
        if (inside(plotRect(row, col), px, py)) {
          useToolOnPlot(row * BEDS.cols + col);
          return;
        }
      }
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.insideCanvas = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.insideCanvas = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    clickAt(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= String(CROPS.length)) {
      const crop = CROPS[Number(key) - 1];
      world.selectedCrop = crop.id;
      world.tool = TOOL_SEED;
      hooks.onAction();
    } else if (key === 'w') { world.tool = TOOL_WATER; hooks.onAction(); }
    else if (key === 'h') { world.tool = TOOL_HARVEST; hooks.onAction(); }
    else if (key === 'x') { world.tool = TOOL_SHOVEL; hooks.onAction(); }
    else if (key === ' ') { event.preventDefault(); sfx.night(); endDay(world); hooks.onEndDay(); }
    else if (key === 'm') { setMuted(!isMuted()); hooks.onAction(); }
    else if (key === 'b') {
      const crop = cropById(world.selectedCrop);
      if (crop) { if (buySeed(world, crop.id)) sfx.coin(); else sfx.error(); hooks.onAction(); }
    }
  });

  return pointer;
}
