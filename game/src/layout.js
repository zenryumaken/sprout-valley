// Sprout Valley — where everything sits on the 1280x720 garden.
// One source of truth for the geometry: render.js draws here, input.js
// hit-tests here, so a button never drifts away from its click zone.

import { BEDS, FIELD } from './config.js';

export const TOP_BAR = { x: 0, y: 0, w: FIELD.width, h: 56 };
export const LEFT_RAIL = { x: 12, y: 68, w: 196, h: 584 };
export const RIGHT_RAIL = { x: 1072, y: 68, w: 196, h: 584 };
export const GARDEN = { x: 224, y: 68, w: 836, h: 560 };
export const BOTTOM_BAR = { x: 12, y: 660, w: FIELD.width - 24, h: 48 };

const GAP = 10;

/** The rectangle of one garden plot, in logical coordinates. */
export function plotRect(row, col) {
  const pw = (GARDEN.w - GAP * (BEDS.cols - 1)) / BEDS.cols;
  const ph = (GARDEN.h - GAP * (BEDS.rows - 1)) / BEDS.rows;
  return {
    x: GARDEN.x + col * (pw + GAP),
    y: GARDEN.y + row * (ph + GAP),
    w: pw,
    h: ph,
  };
}

/** The rectangle of one seed-shop row (0-based, five crops). */
export function shopRect(index) {
  return { x: LEFT_RAIL.x + 6, y: 120 + index * 72, w: LEFT_RAIL.w - 12, h: 66 };
}

/** The rectangle of the Sell All button under the basket. */
export function sellRect() {
  return { x: LEFT_RAIL.x + 6, y: 604, w: LEFT_RAIL.w - 12, h: 36 };
}

/** The season-goal banner shown in the middle of the garden. */
export const BANNER = { x: 390, y: 240, w: 500, h: 150 };

/** The rectangle of one tool button (0-based, four tools). */
export function toolRect(index) {
  return { x: RIGHT_RAIL.x + 6, y: 108 + index * 62, w: RIGHT_RAIL.w - 12, h: 54 };
}

/** The big End Day button at the bottom of the right rail. */
export function endDayRect() {
  return { x: RIGHT_RAIL.x + 6, y: 588, w: RIGHT_RAIL.w - 12, h: 56 };
}

/** The mute toggle in the top bar's right corner. */
export function muteRect() {
  return { x: FIELD.width - 52, y: 10, w: 40, h: 36 };
}

/** True when a point in logical coordinates falls inside a rectangle. */
export function inside(rect, px, py) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}
