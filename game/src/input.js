// LAST HARVEST — mouse and keyboard: every click goes through the hit zones
// render.js publishes, so the buttons you see are the buttons you press.
import { CROPS, VIEW } from './config.js';
import {
  TOOL_SEED, TOOL_CAN, TOOL_HAND, TOOL_HOE,
  applyTool, buySeed, sellAll, deliverOrder, buyUpgrade, endDay, resetWorld, say,
} from './world.js';
import { hitZones, plotRect } from './render.js';

/** Convert a pointer event to logical 1280x720 canvas coordinates. */
function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function zoneAt(zones, x, y) {
  for (let i = zones.length - 1; i >= 0; i -= 1) {
    const z = zones[i];
    if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z;
  }
  return null;
}

/** Handle one click at logical coordinates. Returns true when handled. */
export function handleClick(world, ui, x, y, sound) {
  const zones = hitZones(world, ui);
  const zone = zoneAt(zones, x, y);
  if (!zone) return false;
  if (zone.id === 'dismiss-title') {
    ui.title = false;
    return true;
  }
  if (zone.id === 'restart') {
    resetWorld(world, (world.seed + 1) % 9973);
    ui.title = false;
    return true;
  }
  if (zone.id === 'close-upgrades') {
    ui.showUpgrades = false;
    return true;
  }
  if (zone.id === 'buy-upgrade') {
    if (buyUpgrade(world, zone.data)) sound.play('coin');
    return true;
  }
  if (zone.id === 'upgrades') {
    ui.showUpgrades = true;
    return true;
  }
  if (zone.id === 'mute') {
    ui.muted = !ui.muted;
    sound.setMuted(ui.muted);
    return true;
  }
  if (zone.id === 'end-day') {
    endDay(world);
    sound.play('day');
    return true;
  }
  if (zone.id === 'sell-all') {
    if (sellAll(world) > 0) sound.play('coin');
    return true;
  }
  if (zone.id === 'tool') {
    world.tool = zone.data;
    return true;
  }
  if (zone.id === 'seed') {
    if (world.tool === TOOL_SEED && world.selectedCrop === zone.data) {
      // Second click on the same seed buys one more.
      if (buySeed(world, zone.data)) sound.play('coin');
    } else {
      world.selectedCrop = zone.data;
      world.tool = TOOL_SEED;
      if ((world.seeds[zone.data] || 0) <= 0) {
        if (buySeed(world, zone.data)) sound.play('coin');
      }
    }
    return true;
  }
  if (zone.id === 'order') {
    if (deliverOrder(world, zone.data)) sound.play('coin');
    return true;
  }
  if (zone.id === 'plot') {
    const before = world.plots[zone.data].stage;
    if (applyTool(world, zone.data)) {
      if (world.tool === TOOL_CAN) sound.play('water');
      else if (world.tool === TOOL_HAND) sound.play('harvest');
      else if (world.tool === TOOL_SEED) sound.play('plant');
      else if (world.tool === TOOL_HOE) sound.play('clear');
      void before;
    }
    return true;
  }
  return false;
}

/** Track the mouse for hover highlights and the watering-can cursor. */
export function attachMouse(canvas, world, ui, sound) {
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(canvas, event);
    ui.mouse = p;
    ui.hoverPlot = -1;
    for (let i = 0; i < world.plots.length; i += 1) {
      const r = plotRect(i);
      if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) {
        ui.hoverPlot = i;
        break;
      }
    }
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hoverPlot = -1;
  });
  canvas.addEventListener('click', (event) => {
    const p = toLogical(canvas, event);
    handleClick(world, ui, p.x, p.y, sound);
  });
}

/** Keyboard shortcuts: seeds 1-9/0, C can, H hand, X hoe, U upgrades, Space day. */
export function attachKeyboard(world, ui, sound) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      if (!ui.title && !world.over && !ui.showUpgrades) {
        endDay(world);
        sound.play('day');
      }
      return;
    }
    if (key === 'u') {
      ui.showUpgrades = !ui.showUpgrades;
      return;
    }
    if (key === 'm') {
      ui.muted = !ui.muted;
      sound.setMuted(ui.muted);
      return;
    }
    if (key === 'r' && world.over) {
      resetWorld(world, (world.seed + 1) % 9973);
      ui.title = false;
      return;
    }
    if (key === 'c') { world.tool = TOOL_CAN; return; }
    if (key === 'h') { world.tool = TOOL_HAND; return; }
    if (key === 'x') { world.tool = TOOL_HOE; return; }
    const digits = '1234567890';
    const di = digits.indexOf(key);
    if (di >= 0 && di < CROPS.length) {
      const crop = CROPS[di];
      world.selectedCrop = crop.id;
      world.tool = TOOL_SEED;
      if ((world.seeds[crop.id] || 0) <= 0) buySeed(world, crop.id);
    }
  });
}

/** Announce the game state for screen readers (polite, throttled by the browser). */
export function announce(world) {
  const el = document.getElementById('status');
  if (!el) return;
  el.textContent = `Day ${world.day} of 7, ${world.coins} coins, ${world.stats.harvested} crops harvested, ${world.feats.length} of 20 feats. ${world.message}`;
}
