// LAST HARVEST — screenshot scenes behind ?shot=cover|plant|harvest|fair.
// Each one plays the real rules forward from a fresh world for a fixed
// number of days, planting and watering through the same functions a player
// uses, so the frame is what a real game looks like and the same seed always
// gives the same frame. The clock is frozen, so the frame never moves.
import { CROPS } from './config.js';
import {
  TOOL_CAN, TOOL_HAND, resetWorld, plantSeed, waterPlot, harvestPlot,
  endDay, sellAll, buySeed, deliverOrder,
} from './world.js';
import { plotRect } from './render.js';

/** Water every planted plot once. */
function waterAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) waterPlot(world, i);
  }
}

/** Plant a crop on a plot, buying a seed first if the stall must supply it. */
function plant(world, index, cropId) {
  if ((world.seeds[cropId] || 0) <= 0) {
    world.coins += 50;
    buySeed(world, cropId);
  }
  plantSeed(world, index, cropId);
}

/** Day 1 planting: a spread of fast, medium and slow crops. */
function plantDayOne(world) {
  const plan = [
    [0, 'lettuce'], [1, 'carrot'], [2, 'strawberry'], [3, 'tomato'], [4, 'chili'], [5, 'corn'],
    [6, 'pumpkin'], [7, 'watermelon'], [8, 'sunflower'], [9, 'eggplant'], [10, 'potato'], [11, 'bean'],
  ];
  for (const [index, crop] of plan) plant(world, index, crop);
}

/** Advance `days` full days, watering everything each morning. */
function playDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(world);
    endDay(world);
    if (world.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * ('title' | 'play' | 'fair') plus a mouse position for the watering can.
 */
export function stageShot(name, world, ui) {
  resetWorld(world, 1);
  ui.title = false;
  ui.showUpgrades = false;
  world.tool = TOOL_CAN;
  if (name === 'plant') {
    plant(world, 0, 'lettuce');
    plant(world, 1, 'carrot');
    plant(world, 2, 'tomato');
    plant(world, 6, 'pumpkin');
    waterPlot(world, 0);
    waterPlot(world, 1);
    world.weather = 'sunny';
    world.dayTime = 12;
    world.tool = TOOL_CAN;
    ui.mouse = { x: plotRect(3).x + 64, y: plotRect(3).y + 70 };
    ui.hoverPlot = 3;
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    plantDayOne(world);
    playDays(world, 4);
    // Plant a late row so sprouts and growers show beside the ripe beds.
    plant(world, 12, 'bean');
    plant(world, 13, 'lettuce');
    plant(world, 14, 'carrot');
    waterAll(world);
    endDay(world);
    // Harvest a few ripe crops into the basket, then sell nothing.
    for (let i = 0; i < world.plots.length; i += 1) {
      if (world.plots[i].stage >= 5 && (i % 3 === 0)) harvestPlot(world, i);
    }
    // Fill one order from the basket if it is possible.
    for (let o = 0; o < world.orders.length; o += 1) {
      if (deliverOrder(world, o)) break;
    }
    world.coins += 180;
    world.message = 'Day 6 — Autumn harvest! Ripe crops ready for the stall.';
    world.messageUntil = 99999;
    world.weather = 'sunny';
    world.dayTime = 52;
    world.tool = TOOL_HAND;
    const ripe = world.plots.findIndex((p) => p.stage >= 5);
    if (ripe >= 0) {
      ui.mouse = { x: plotRect(ripe).x + 64, y: plotRect(ripe).y + 70 };
      ui.hoverPlot = ripe;
    }
    return { screen: 'play' };
  }
  if (name === 'fair') {
    plantDayOne(world);
    playDays(world, 6);
    // Harvest everything ripe, sell it all, then close the week.
    for (let i = 0; i < world.plots.length; i += 1) {
      if (world.plots[i].stage >= 5) harvestPlot(world, i);
    }
    sellAll(world);
    endDay(world);
    world.tool = TOOL_CAN;
    return { screen: 'fair' };
  }
  // Default: the cover — Day 4, Summer, beds at every stage at once.
  plantDayOne(world);
  playDays(world, 2);
  plant(world, 12, 'bean');
  plant(world, 13, 'lettuce');
  plant(world, 14, 'carrot');
  plant(world, 15, 'tomato');
  waterAll(world);
  endDay(world);
  // One ripe harvest into the basket so it shows, and a pest for drama.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].stage >= 5) {
      harvestPlot(world, i);
      break;
    }
  }
  world.plots[10].pest = true;
  world.weather = 'sunny';
  world.dayTime = 38;
  world.coins = 342;
  world.tool = TOOL_CAN;
  const ripe = world.plots.findIndex((p) => p.stage >= 5);
  const target = ripe >= 0 ? ripe : 3;
  ui.mouse = { x: plotRect(target).x + 64, y: plotRect(target).y + 70 };
  ui.hoverPlot = target;
  return { screen: 'play' };
}
