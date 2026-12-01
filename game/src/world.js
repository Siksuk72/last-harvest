// LAST HARVEST — the garden's rules: plant, water, grow, harvest, sell.
// One world object, plain data plus the functions that change it. The
// renderer reads this state only; the screenshot stager drives these same
// functions, so a staged frame is a real game state.
import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, DAYS_TOTAL, DAY_SECONDS, START_COINS,
  CROPS, CROP_BY_ID, REGULARS, UPGRADES, DAILY_QUOTA, seasonOf,
} from './config.js';
import { makeRandom, randInt, pick, shuffle } from './random.js';

export const TOOL_SEED = 'seed';
export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';
export const TOOL_HOE = 'hoe';

/** A fresh plot: nothing planted, dry soil. */
function emptyPlot() {
  return { crop: null, stage: 0, progress: 0, water: 0, dryDays: 0, pest: false };
}

/** A fresh world. `seed` drives weather, pests and orders. */
export function createWorld(seed = 1) {
  const world = {
    seed,
    rng: makeRandom(seed),
    day: 1,
    dayTime: 0,
    weather: 'sunny',
    coins: START_COINS,
    earnedToday: 0,
    earnedTotal: 0,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    seeds: {},
    basket: {},
    orders: [],
    upgrades: [],
    feats: [],
    tool: TOOL_CAN,
    selectedCrop: 'tomato',
    message: 'Welcome to Nenek\'s Rooftop Garden — plant before the Frost Fair!',
    messageUntil: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, ordersDone: 0, ordersToday: 0, pestsCleared: 0 },
    harvestedKinds: [],
    over: false,
    fairScore: 0,
    clock: 0,
  };
  for (const crop of CROPS) {
    world.seeds[crop.id] = 0;
    world.basket[crop.id] = 0;
  }
  // Starter seeds so the first day can be played at once.
  world.seeds.tomato = 3;
  world.seeds.lettuce = 3;
  world.seeds.carrot = 2;
  rollWeather(world);
  dealOrders(world);
  return world;
}

/** Back to day 1 with a new seed. */
export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  Object.keys(world).forEach((k) => delete world[k]);
  Object.assign(world, fresh);
}

export function hasUpgrade(world, id) {
  return world.upgrades.includes(id);
}

export function season(world) {
  return seasonOf(world.day);
}

export function seedPrice(world, crop) {
  const base = crop.seedCost;
  return hasUpgrade(world, 'pouch') ? Math.max(1, Math.ceil(base * 0.75)) : base;
}

export function sellPrice(world, crop) {
  let price = crop.sell;
  if (crop.season === season(world)) price = Math.round(price * 1.5);
  if (hasUpgrade(world, 'greenhouse')) price = Math.round(price * 1.25);
  return price;
}

export function dayQuota(world) {
  return DAILY_QUOTA[Math.min(world.day, DAYS_TOTAL) - 1];
}

export function plotIndex(bed, col) {
  return bed * PLOTS_PER_BED + col;
}

export function bedOf(index) {
  return Math.floor(index / PLOTS_PER_BED);
}

export function say(world, text, seconds = 4) {
  world.message = text;
  world.messageUntil = world.clock + seconds;
}

/** Roll today's weather from the seeded rng. */
export function rollWeather(world) {
  const roll = world.rng();
  if (world.day >= 7) {
    world.weather = 'cloudy';
    return;
  }
  world.weather = roll < 0.45 ? 'sunny' : roll < 0.7 ? 'cloudy' : roll < 0.88 ? 'rain' : 'storm';
  if (world.weather === 'rain' || world.weather === 'storm') {
    for (const plot of world.plots) if (plot.crop) plot.water = 2;
  }
}

/** Deal three fresh orders from the regulars. */
export function dealOrders(world) {
  const customers = shuffle(world.rng, [...REGULARS]).slice(0, 3);
  world.orders = customers.map((customer) => {
    const crop = pick(world.rng, CROPS);
    const qty = randInt(world.rng, 2, 4);
    let reward = crop.sell * qty + 6;
    if (crop.id === customer.likes) reward += 8;
    return { customerId: customer.id, cropId: crop.id, qty, reward, done: false };
  });
  world.stats.ordersToday = 0;
}

export function customerOf(order) {
  return REGULARS.find((r) => r.id === order.customerId);
}

/** Plant a seed on an empty plot. Returns true when it worked. */
export function plantSeed(world, index, cropId) {
  const plot = world.plots[index];
  const crop = CROP_BY_ID[cropId];
  if (!plot || plot.crop || !crop) return false;
  if ((world.seeds[cropId] || 0) <= 0) {
    say(world, `No ${crop.name} seeds left — buy more at the stall.`);
    return false;
  }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.stage = 1;
  plot.progress = 0;
  plot.water = 0;
  plot.dryDays = 0;
  plot.pest = false;
  world.stats.planted += 1;
  checkFeats(world);
  return true;
}

/** Water a plot: +1 moisture, +2 with the big can. */
export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return false;
  if (plot.water >= 2) {
    say(world, 'That plot is already soaked.');
    return false;
  }
  plot.water = Math.min(2, plot.water + (hasUpgrade(world, 'bigcan') ? 2 : 1));
  plot.dryDays = 0;
  world.stats.watered += 1;
  checkFeats(world);
  return true;
}

/** Harvest a ripe crop into the basket. */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop || plot.stage < 5) return false;
  const crop = CROP_BY_ID[plot.crop];
  const yieldCount = 1 + (hasUpgrade(world, 'compost') ? 1 : 0);
  world.basket[plot.crop] += yieldCount;
  world.stats.harvested += yieldCount;
  if (!world.harvestedKinds.includes(plot.crop)) world.harvestedKinds.push(plot.crop);
  say(world, `Harvested ${yieldCount} ${crop.name}${yieldCount > 1 ? 's' : ''} — into the basket!`);
  world.plots[index] = emptyPlot();
  checkFeats(world);
  return true;
}

/** Clear aphids (or a withered crop) off a plot with the hoe. */
export function clearPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  if (plot.pest) {
    plot.pest = false;
    world.stats.pestsCleared += 1;
    say(world, 'Aphids cleared — the plant can breathe again.');
    checkFeats(world);
    return true;
  }
  if (plot.crop) {
    say(world, 'Hoe is for pests — use the hand to harvest, or let it grow.');
    return false;
  }
  return false;
}

/** Buy one seed of a crop. */
export function buySeed(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return false;
  const price = seedPrice(world, crop);
  if (world.coins < price) {
    say(world, `Not enough coins for ${crop.name} seeds (${price}c). Sell something first!`);
    return false;
  }
  world.coins -= price;
  world.seeds[cropId] += 1;
  world.selectedCrop = cropId;
  world.tool = TOOL_SEED;
  return true;
}

/** Sell one harvested crop from the basket. */
export function sellCrop(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || (world.basket[cropId] || 0) <= 0) return false;
  world.basket[cropId] -= 1;
  const price = sellPrice(world, crop);
  world.coins += price;
  world.earnedToday += price;
  world.earnedTotal += price;
  world.stats.sold += 1;
  if (crop.season === season(world)) unlockFeat(world, 'seasonal');
  checkFeats(world);
  return true;
}

/** Sell the whole basket at once. */
export function sellAll(world) {
  let gained = 0;
  let count = 0;
  for (const crop of CROPS) {
    while ((world.basket[crop.id] || 0) > 0) {
      world.basket[crop.id] -= 1;
      gained += sellPrice(world, crop);
      count += 1;
    }
  }
  if (count === 0) {
    say(world, 'The basket is empty — harvest something ripe first.');
    return 0;
  }
  world.coins += gained;
  world.earnedToday += gained;
  world.earnedTotal += gained;
  world.stats.sold += count;
  say(world, `Sold ${count} crops for ${gained} coins at the stall!`);
  checkFeats(world);
  return gained;
}

/** Deliver an order when the basket holds enough of the crop. */
export function deliverOrder(world, orderIndex) {
  const order = world.orders[orderIndex];
  if (!order || order.done) return false;
  if ((world.basket[order.cropId] || 0) < order.qty) {
    const crop = CROP_BY_ID[order.cropId];
    say(world, `Need ${order.qty} ${crop.name} for ${customerOf(order).name} — you have ${world.basket[order.cropId] || 0}.`);
    return false;
  }
  world.basket[order.cropId] -= order.qty;
  let reward = order.reward;
  if (hasUpgrade(world, 'trowel')) reward *= 2;
  world.coins += reward;
  world.earnedToday += reward;
  world.earnedTotal += reward;
  order.done = true;
  world.stats.ordersDone += 1;
  world.stats.ordersToday += 1;
  say(world, `${customerOf(order).name} is delighted — +${reward} coins!`);
  checkFeats(world);
  return true;
}

/** Buy an upgrade from the stall. */
export function buyUpgrade(world, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade || hasUpgrade(world, id)) return false;
  if (world.coins < upgrade.cost) {
    say(world, `Need ${upgrade.cost} coins for ${upgrade.name}.`);
    return false;
  }
  world.coins -= upgrade.cost;
  world.upgrades.push(id);
  say(world, `Bought ${upgrade.name}! ${upgrade.desc}`);
  unlockFeat(world, 'upgrade');
  checkFeats(world);
  return true;
}

export function unlockFeat(world, id) {
  if (!world.feats.includes(id)) {
    world.feats.push(id);
    return true;
  }
  return false;
}

/** Feat checks that run after every action. */
export function checkFeats(world) {
  const s = world.stats;
  if (s.planted >= 1) unlockFeat(world, 'first-seed');
  if (s.watered >= 1) unlockFeat(world, 'first-water');
  if (s.harvested >= 1) unlockFeat(world, 'first-harvest');
  if (s.sold >= 1) unlockFeat(world, 'first-sale');
  if (s.ordersDone >= 1) unlockFeat(world, 'first-order');
  if (s.harvested >= 10) unlockFeat(world, 'ten-harvests');
  if (world.plots.every((p) => p.crop)) unlockFeat(world, 'all-beds');
  if (hasHarvested(world, 'pumpkin')) unlockFeat(world, 'pumpkin-king');
  if (hasHarvested(world, 'watermelon')) unlockFeat(world, 'watermelon');
  if (world.weather === 'rain') unlockFeat(world, 'rain-day');
  if (s.pestsCleared >= 1) unlockFeat(world, 'pest-free');
  if (world.coins >= 100) unlockFeat(world, 'rich-100');
  if (world.coins >= 300) unlockFeat(world, 'rich-300');
  if (s.ordersToday >= 3) unlockFeat(world, 'three-orders');
  if (world.harvestedKinds.length >= 6) unlockFeat(world, 'all-crops');
  if (world.earnedTotal >= 500) unlockFeat(world, 'grand-harvest');
  if (world.day >= 7) unlockFeat(world, 'fair-ready');
}

/** Helper used by the pumpkin feat: has a pumpkin ever been harvested. */
export function hasHarvested(world, cropId) {
  return world.harvestedKinds.includes(cropId);
}

/** Grow one day: watered crops advance, dry crops suffer, pests may arrive. */
export function endDay(world) {
  if (world.over) return;
  const metQuota = world.earnedToday >= dayQuota(world);
  if (metQuota) {
    unlockFeat(world, 'quota-day');
    world.coins += 10;
    say(world, `Day ${world.day} quota met — the committee adds a 10c bonus!`);
  }
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (plot.pest) {
      plot.dryDays += 1;
      continue;
    }
    if (plot.water > 0) {
      // Growth is paced by the crop: progress 0..1 over growDays watered days.
      const crop = CROP_BY_ID[plot.crop];
      const gain = (1 + (hasUpgrade(world, 'fertilizer') ? 0.5 : 0)) / crop.growDays;
      plot.progress = Math.min(1, plot.progress + gain);
      plot.stage = Math.min(5, 1 + Math.floor(plot.progress * 4));
      plot.water = Math.max(0, plot.water - 1);
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        // Withered: the crop dies back to bare soil.
        say(world, `A ${CROP_BY_ID[plot.crop].name} withered — dry soil kills. Water daily!`);
        const i = world.plots.indexOf(plot);
        world.plots[i] = emptyPlot();
      }
    }
  }
  // Pests: a few aphids may settle overnight.
  if (!hasUpgrade(world, 'scarecrow')) {
    const pestChance = world.weather === 'storm' ? 0.16 : 0.08;
    for (const plot of world.plots) {
      if (plot.crop && !plot.pest && world.rng() < pestChance) plot.pest = true;
    }
  }
  world.day += 1;
  world.dayTime = 0;
  world.earnedToday = 0;
  if (world.day > DAYS_TOTAL) {
    world.over = true;
    world.fairScore = world.coins + world.stats.harvested * 5 + world.feats.length * 10 + world.stats.ordersDone * 15;
    say(world, 'The Frost Fair is here — see how your week scored!');
    checkFeats(world);
    return;
  }
  if (hasUpgrade(world, 'drip')) {
    for (const plot of world.plots) if (plot.crop) plot.water = 2;
  }
  rollWeather(world);
  dealOrders(world);
  if (world.weather === 'rain' || world.weather === 'storm') {
    say(world, `Day ${world.day} — ${season(world)}, ${world.weather}! Rain watered every bed.`);
  } else {
    say(world, `Day ${world.day} — ${season(world)}, ${world.weather}. New orders at the stall!`);
  }
  checkFeats(world);
}

/** Advance the real-time clock; the day ends when its seconds run out. */
export function tick(world, dt) {
  world.clock += dt;
  if (world.over) return;
  world.dayTime += dt;
  if (world.dayTime >= DAY_SECONDS) endDay(world);
}

/** Apply the selected tool to a plot. Returns true when something happened. */
export function applyTool(world, index) {
  if (world.over) return false;
  if (world.tool === TOOL_SEED) return plantSeed(world, index, world.selectedCrop);
  if (world.tool === TOOL_CAN) return waterPlot(world, index);
  if (world.tool === TOOL_HAND) return harvestPlot(world, index);
  if (world.tool === TOOL_HOE) return clearPlot(world, index);
  return false;
}
