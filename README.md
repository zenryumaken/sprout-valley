[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/zenryumaken/sprout-valley/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/zenryumaken/sprout-valley/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# 🌱 Sprout Valley — a gardening game

Plant seeds, water them, harvest ripe crops and sell the harvest before
winter — a complete gardening game that runs offline in a desktop browser
from its own files. Made for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

## How to play

- **Plant** — pick a seed in the shop (or press 1–5), click an empty bed.
- **Water** — take the watering can (W) and click a thirsty plot. Rain does it free.
- **Harvest** — pick ripe crops (H) into the basket, then **Sell all** for coins.
- **End Day** (Space) — the garden grows overnight; watered crops ripen.
- **Seasons** — Spring, Summer, Autumn, Winter on the calendar. Each season
  stars one crop: it grows a day faster and sells for double. Plan what to
  plant against the season, not just what is cheap.
- **Goal** — earn 2,500 coins before Day 25. Weeds creep in overnight; clear
  them with the shovel (X) or they block growth.

Five crops on different schedules: Carrot (2 days), Lettuce (2), Tomato (3),
Sunflower (4), Pumpkin (5). Water and soil carry between days, so a dry bed
stalls and a soaked one thrives.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network, no libraries: plain HTML, CSS and JavaScript
under `game/`, with the hand-in program `main.ts` at the root.

---

<sub>Entered on [make.fun](https://make.fun/?ref=eeggzeyh&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
