// LAST HARVEST — all canvas drawing: sky, beds, crops, HUD, stall panels.
// Everything is drawn from the world state, so a screenshot is the game.
import {
  VIEW, COLORS, CROPS, CROP_BY_ID, REGULARS, UPGRADES, DAYS_TOTAL, DAY_SECONDS,
  BEDS, PLOTS_PER_BED, PLOT_COUNT, STAGE_NAMES, WEATHER_LABEL, SEASON_COLOR,
  seasonOf, FAIR_TITLE, GARDEN_NAME, FAIR_LINE,
} from './config.js';
import {
  TOOL_SEED, TOOL_CAN, TOOL_HAND, TOOL_HOE, hasUpgrade, season, dayQuota,
  sellPrice, seedPrice, customerOf, bedOf,
} from './world.js';

// ---- layout (1280x720 logical) ----
export const LAYOUT = {
  hudH: 88,
  bedsX: 24,
  bedsY: 120,
  plotW: 128,
  plotH: 140,
  plotGapX: 12,
  plotGapY: 16,
  sideX: 888,
  sideW: 376,
  toolsY: 92,
  toolsH: 48,
  seedsY: 158,
  basketY: 438,
  ordersY: 532,
  bottomY: 648,
  bottomH: 64,
};

export function plotRect(index) {
  const bed = bedOf(index);
  const col = index % PLOTS_PER_BED;
  return {
    x: LAYOUT.bedsX + col * (LAYOUT.plotW + LAYOUT.plotGapX),
    y: LAYOUT.bedsY + bed * (LAYOUT.plotH + LAYOUT.plotGapY),
    w: LAYOUT.plotW,
    h: LAYOUT.plotH,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- sky and ground ----

function drawSky(ctx, world) {
  const seasonName = season(world);
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  if (world.weather === 'rain' || world.weather === 'storm') {
    grad.addColorStop(0, '#7d9bb5');
    grad.addColorStop(1, '#b9c9c9');
  } else if (seasonName === 'Winter') {
    grad.addColorStop(0, '#a8c8e0');
    grad.addColorStop(1, '#e8f0f0');
  } else if (seasonName === 'Autumn') {
    grad.addColorStop(0, '#f2b880');
    grad.addColorStop(1, '#fbe8c8');
  } else {
    grad.addColorStop(0, COLORS.skyTop);
    grad.addColorStop(1, COLORS.skyBottom);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun or storm cloud
  if (world.weather === 'sunny' || world.weather === 'cloudy') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.beginPath();
    ctx.arc(1180, 52, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[180, 46, 1], [520, 30, 0.7], [900, 60, 0.85]]) {
    ellipse(ctx, cx, cy, 46 * s, 15 * s);
    ellipse(ctx, cx + 30 * s, cy + 5, 34 * s, 12 * s);
    ellipse(ctx, cx - 32 * s, cy + 6, 30 * s, 11 * s);
  }
  // Rooftop skyline behind the garden
  ctx.fillStyle = '#5d6b7a';
  const roofs = [[0, 210, 150, 60], [150, 190, 120, 80], [700, 200, 180, 70], [1060, 185, 220, 85]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#4a5663';
    ctx.fillRect(x + 12, y - 18, 26, 18);
    ctx.fillStyle = '#5d6b7a';
  }
  // Grass ground
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 270, VIEW.width, VIEW.height - 270);
  ctx.fillStyle = COLORS.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 137) % VIEW.width;
    const gy = 300 + ((i * 89) % 380);
    ctx.fillRect(gx, gy, 26, 5);
  }
  // Rain streaks
  if (world.weather === 'rain' || world.weather === 'storm') {
    ctx.strokeStyle = 'rgba(180,210,235,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i += 1) {
      const rx = (i * 97 + (world.clock * 40) % 60) % VIEW.width;
      const ry = (i * 53) % 300;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
}

// ---- crops ----

/** Draw one crop at growth stage (1-5) centred at (cx, baseY), height h. */
export function drawCrop(ctx, crop, stage, cx, baseY, h) {
  if (stage <= 0 || !crop) return;
  if (stage === 1) {
    ctx.fillStyle = '#3a2a18';
    for (const [dx, dy] of [[-10, -4], [6, -2], [-2, -8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const leafC = crop.leaf;
  const s = h / 90;
  ctx.strokeStyle = leafC;
  ctx.lineWidth = 4 * s;
  if (stage === 2) {
    leaf(ctx, cx, baseY, 26 * s, -0.7, leafC);
    leaf(ctx, cx, baseY, 26 * s, -2.4, leafC);
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14 * s);
    ctx.stroke();
    return;
  }
  // Stem
  const top = baseY - h * (stage >= 4 ? 0.95 : 0.7);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, top);
  ctx.stroke();
  leaf(ctx, cx, baseY - h * 0.3, 34 * s, -0.6, leafC);
  leaf(ctx, cx, baseY - h * 0.45, 34 * s, -2.5, leafC);
  if (stage === 3) {
    leaf(ctx, cx, baseY - h * 0.55, 28 * s, -1.2, leafC);
    return;
  }
  // Flowering (stage 4): a bloom on top
  if (crop.shape === 'flower') {
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * 13 * s, top + Math.sin(a) * 13 * s, 8 * s, 8 * s);
    }
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath();
    ctx.arc(cx, top, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = crop.shape === 'leafy' ? '#fff3d6' : '#ffffff';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - 0.4;
      ellipse(ctx, cx + Math.cos(a) * 9 * s, top + Math.sin(a) * 9 * s, 6 * s, 6 * s);
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, top, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage < 5) return;
  // Ripe fruit
  ctx.fillStyle = crop.color;
  if (crop.shape === 'leafy') {
    ctx.fillStyle = crop.color;
    ellipse(ctx, cx, baseY - 14 * s, 30 * s, 20 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, cx - 8 * s, baseY - 20 * s, 12 * s, 7 * s);
  } else if (crop.shape === 'root') {
    ellipse(ctx, cx - 12 * s, baseY - 8 * s, 10 * s, 14 * s);
    ellipse(ctx, cx + 12 * s, baseY - 6 * s, 10 * s, 14 * s);
    ellipse(ctx, cx, baseY - 12 * s, 11 * s, 15 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ellipse(ctx, cx - 4 * s, baseY - 16 * s, 5 * s, 4 * s);
  } else if (crop.shape === 'tall') {
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, cx - 14 * s, baseY - h * 0.55, 8 * s, 20 * s);
    ellipse(ctx, cx + 14 * s, baseY - h * 0.55, 8 * s, 20 * s);
    ctx.fillStyle = '#8a5a2e';
    ellipse(ctx, cx, baseY - h * 0.75, 7 * s, 16 * s);
  } else if (crop.shape === 'pod') {
    for (const dx of [-16, 0, 16]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - h * 0.5, 6 * s, 14 * s, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'vine') {
    for (const [dx, dy] of [[-14, -30], [12, -44], [-4, -58]]) {
      ctx.fillStyle = '#7ec850';
      ellipse(ctx, cx + dx * s, baseY + dy * s, 7 * s, 12 * s);
    }
  } else {
    // round fruit: tomato, strawberry, eggplant, pumpkin, watermelon
    const r = crop.id === 'pumpkin' || crop.id === 'watermelon' ? 17 * s : 11 * s;
    for (const [dx, dy] of [[-16, -26], [14, -34], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + dx * s - r * 0.3, baseY + dy * s - r * 0.35, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
    }
  }
}

/** A small watering can, drawn at (x, y) — the player's cursor when watering. */
function drawCan(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = COLORS.water;
  roundRect(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.waterDark;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(30, -2);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.waterDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-18, -2, 9, Math.PI * 0.6, Math.PI * 1.6);
  ctx.stroke();
  ctx.fillStyle = '#bfe6f7';
  for (const [dx, dy] of [[34, -16], [38, -8], [32, -6]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- beds ----

function drawBeds(ctx, world, ui) {
  const bedNames = ['BED A — Herbs & Greens', 'BED B — Summer Row', 'BED C — Autumn Row'];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const plot = world.plots[i];
    const r = plotRect(i);
    // Wooden frame
    ctx.fillStyle = COLORS.woodDark;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
    ctx.fill();
    // Soil
    ctx.fillStyle = plot.water > 0 ? COLORS.soilWet : COLORS.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let k = 0; k < 3; k += 1) {
      ctx.fillRect(r.x + 10, r.y + 14 + k * 12, r.w - 20, 3);
    }
    // Hover highlight
    if (ui.hoverPlot === i && !world.over) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = CROP_BY_ID[plot.crop];
      drawCrop(ctx, crop, plot.stage, r.x + r.w / 2, r.y + r.h - 26, 78);
      if (plot.stage >= 5) {
        ctx.fillStyle = '#2f7d46';
        roundRect(ctx, r.x + r.w / 2 - 34, r.y + 6, 68, 20, 10);
        ctx.fill();
        text(ctx, 'RIPE!', r.x + r.w / 2, r.y + 17, 12, '#ffffff', 'center');
      }
      // Water drops
      if (plot.water > 0) {
        ctx.fillStyle = '#7cc8ee';
        for (let d = 0; d < plot.water; d += 1) {
          ctx.beginPath();
          ctx.arc(r.x + 14 + d * 14, r.y + r.h - 12, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Aphids
      if (plot.pest) {
        ctx.fillStyle = '#1c1c1c';
        for (const [dx, dy] of [[-14, -40], [10, -52], [0, -30]]) {
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2 + dx, r.y + r.h + dy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = COLORS.danger;
        ctx.beginPath();
        ctx.arc(r.x + r.w - 14, r.y + 14, 11, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, '!', r.x + r.w - 14, r.y + 15, 14, '#ffffff', 'center');
      }
      text(ctx, crop.short, r.x + r.w / 2, r.y + r.h - 8, 11, 'rgba(255,255,255,0.85)', 'center');
    } else {
      text(ctx, 'tilled soil', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,0.55)', 'center');
      if (world.tool === TOOL_SEED) {
        text(ctx, `plant ${CROP_BY_ID[world.selectedCrop].short}`, r.x + r.w / 2, r.y + r.h / 2 + 18, 11, '#ffd166', 'center');
      }
    }
  }
  // Labels last, so the row above never covers them.
  for (let bed = 0; bed < BEDS; bed += 1) {
    const y = LAYOUT.bedsY + bed * (LAYOUT.plotH + LAYOUT.plotGapY);
    text(ctx, bedNames[bed], LAYOUT.bedsX, y - 9, 12, '#ffffff', 'left');
  }
}

// ---- HUD ----

function drawHUD(ctx, world) {
  // Top bar
  ctx.fillStyle = 'rgba(43,33,24,0.88)';
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.hudH);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(0, LAYOUT.hudH - 4, VIEW.width, 4);
  text(ctx, FAIR_TITLE, 20, 30, 30, '#ffffff');
  text(ctx, GARDEN_NAME, 20, 58, 13, '#ffd166');
  text(ctx, FAIR_LINE, 20, 76, 11, 'rgba(255,255,255,0.7)');
  // Coins
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, 330, 14, 150, 58, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(352, 43, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b4762a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(352, 43, 15, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'c', 352, 44, 16, '#7d5636', 'center');
  text(ctx, `${world.coins}`, 378, 36, 24, COLORS.ink);
  text(ctx, `today +${world.earnedToday}c`, 378, 60, 12, COLORS.muted);
  // Season calendar: 7 day cells
  const calX = 500;
  text(ctx, `${season(world)} · Day ${Math.min(world.day, DAYS_TOTAL)} of 7 — SEASON CALENDAR`, calX, 22, 11, 'rgba(255,255,255,0.85)');
  for (let d = 1; d <= DAYS_TOTAL; d += 1) {
    const x = calX + (d - 1) * 46;
    const isToday = d === world.day && !world.over;
    const isPast = d < world.day || world.over;
    ctx.fillStyle = isToday ? SEASON_COLOR[seasonOf(d)] : isPast ? '#6b5a44' : COLORS.paper;
    roundRect(ctx, x, 30, 42, 42, 8);
    ctx.fill();
    if (isToday) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, x, 30, 42, 42, 8);
      ctx.stroke();
    }
    text(ctx, `D${d}`, x + 21, 44, 12, isToday || isPast ? '#ffffff' : COLORS.ink, 'center');
    text(ctx, seasonOf(d).slice(0, 3), x + 21, 62, 10, isToday || isPast ? '#ffffff' : COLORS.muted, 'center');
  }
  // Weather + day progress
  const wx = 850;
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, wx, 14, 180, 58, 10);
  ctx.fill();
  text(ctx, WEATHER_LABEL[world.weather], wx + 90, 34, 16, COLORS.ink, 'center');
  const pct = world.over ? 1 : world.dayTime / DAY_SECONDS;
  ctx.fillStyle = '#e3d5b8';
  roundRect(ctx, wx + 12, 50, 156, 10, 5);
  ctx.fill();
  ctx.fillStyle = COLORS.water;
  roundRect(ctx, wx + 12, 50, 156 * pct, 10, 5);
  ctx.fill();
  // Daily quota
  const qx = 1050;
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, qx, 14, 210, 58, 10);
  ctx.fill();
  text(ctx, `Daily goal ${world.earnedToday} / ${dayQuota(world)}c`, qx + 105, 34, 14, COLORS.ink, 'center');
  const qp = Math.min(1, world.earnedToday / dayQuota(world));
  ctx.fillStyle = '#e3d5b8';
  roundRect(ctx, qx + 12, 50, 186, 10, 5);
  ctx.fill();
  ctx.fillStyle = qp >= 1 ? COLORS.green : COLORS.amber;
  roundRect(ctx, qx + 12, 50, 186 * qp, 10, 5);
  ctx.fill();
}

// ---- sidebar: tools, seeds, basket, orders ----

function drawTools(ctx, world) {
  const y = LAYOUT.toolsY;
  const tools = [
    { id: TOOL_CAN, label: 'Watering Can', key: 'C' },
    { id: TOOL_HAND, label: 'Harvest Hand', key: 'H' },
    { id: TOOL_HOE, label: 'Hoe / Pests', key: 'X' },
  ];
  const w = (LAYOUT.sideW - 16) / 3;
  tools.forEach((t, i) => {
    const x = LAYOUT.sideX + i * (w + 8);
    const active = world.tool === t.id;
    ctx.fillStyle = active ? COLORS.green : COLORS.paper;
    roundRect(ctx, x, y, w, LAYOUT.toolsH, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffffff' : COLORS.panelEdge;
    ctx.lineWidth = active ? 3 : 1;
    roundRect(ctx, x, y, w, LAYOUT.toolsH, 10);
    ctx.stroke();
    text(ctx, t.label, x + w / 2, y + 20, 13, active ? '#ffffff' : COLORS.ink, 'center');
    text(ctx, `key ${t.key}`, x + w / 2, y + 38, 10, active ? '#e8f5e9' : COLORS.muted, 'center');
  });
}

function drawSeeds(ctx, world) {
  const y0 = LAYOUT.seedsY;
  text(ctx, 'SEED STALL — click a seed to plant (click again to buy)', LAYOUT.sideX, y0 - 10, 12, '#ffffff');
  const cw = 120;
  const ch = 62;
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = LAYOUT.sideX + col * (cw + 8);
    const y = y0 + row * (ch + 8);
    const selected = world.tool === TOOL_SEED && world.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#fff3d6' : COLORS.paper;
    roundRect(ctx, x, y, cw, ch, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? COLORS.amber : COLORS.panelEdge;
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, x, y, cw, ch, 8);
    ctx.stroke();
    // Mini crop icon
    drawCrop(ctx, crop, 5, x + 22, y + 44, 34);
    text(ctx, crop.name, x + 42, y + 18, 12, COLORS.ink);
    text(ctx, `${seedPrice(world, crop)}c · own ${world.seeds[crop.id] || 0}`, x + 42, y + 38, 11, COLORS.muted);
    text(ctx, `sells ${sellPrice(world, crop)}c`, x + 42, y + 52, 10, COLORS.greenDark);
  });
}

function drawBasket(ctx, world) {
  const y0 = LAYOUT.basketY;
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, LAYOUT.sideX, y0, LAYOUT.sideW, 76, 10);
  ctx.fill();
  text(ctx, 'HARVEST BASKET', LAYOUT.sideX + 12, y0 + 16, 12, COLORS.muted);
  const held = CROPS.filter((c) => (world.basket[c.id] || 0) > 0);
  if (held.length === 0) {
    text(ctx, 'Empty — harvest ripe crops with the hand.', LAYOUT.sideX + 12, y0 + 44, 13, COLORS.muted);
  } else {
    let x = LAYOUT.sideX + 12;
    for (const crop of held.slice(0, 8)) {
      drawCrop(ctx, crop, 5, x + 12, y0 + 56, 26);
      text(ctx, `×${world.basket[crop.id]}`, x + 24, y0 + 56, 13, COLORS.ink);
      x += 62;
    }
  }
  // Sell all button
  ctx.fillStyle = COLORS.gold;
  roundRect(ctx, LAYOUT.sideX + LAYOUT.sideW - 96, y0 + 8, 84, 30, 8);
  ctx.fill();
  text(ctx, 'SELL ALL', LAYOUT.sideX + LAYOUT.sideW - 54, y0 + 24, 12, COLORS.ink, 'center');
}

function drawOrders(ctx, world) {
  const y0 = LAYOUT.ordersY;
  text(ctx, 'REGULARS — market orders (click to deliver)', LAYOUT.sideX, y0 - 10, 12, '#ffffff');
  world.orders.forEach((order, i) => {
    const y = y0 + i * 38;
    const customer = customerOf(order);
    const crop = CROP_BY_ID[order.cropId];
    const have = world.basket[order.cropId] || 0;
    const ready = have >= order.qty && !order.done;
    ctx.fillStyle = order.done ? '#d8e8d0' : ready ? '#fff3d6' : COLORS.paper;
    roundRect(ctx, LAYOUT.sideX, y, LAYOUT.sideW, 32, 8);
    ctx.fill();
    ctx.strokeStyle = ready ? COLORS.amber : COLORS.panelEdge;
    ctx.lineWidth = ready ? 2 : 1;
    roundRect(ctx, LAYOUT.sideX, y, LAYOUT.sideW, 32, 8);
    ctx.stroke();
    drawCrop(ctx, crop, 5, LAYOUT.sideX + 18, y + 24, 20);
    text(ctx, `${customer.name} wants ${order.qty} ${crop.name}`, LAYOUT.sideX + 34, y + 16, 12, COLORS.ink);
    text(ctx, order.done ? 'DELIVERED ✓' : ready ? `deliver → +${order.reward}c` : `${have}/${order.qty} · +${order.reward}c`, LAYOUT.sideX + LAYOUT.sideW - 10, y + 16, 11, order.done ? COLORS.greenDark : ready ? COLORS.amber : COLORS.muted, 'right');
  });
}

// ---- bottom bar ----

function drawBottom(ctx, world, ui) {
  const y = LAYOUT.bottomY;
  ctx.fillStyle = 'rgba(43,33,24,0.88)';
  ctx.fillRect(0, y, VIEW.width, LAYOUT.bottomH);
  // End Day button
  ctx.fillStyle = world.over ? '#8a7a68' : COLORS.amber;
  roundRect(ctx, 16, y + 12, 150, 40, 10);
  ctx.fill();
  text(ctx, world.over ? 'WEEK OVER' : 'END DAY', 91, y + 33, 16, COLORS.ink, 'center');
  // Message line
  const msg = world.clock < world.messageUntil || world.messageUntil === 0 ? world.message : '';
  text(ctx, msg, 190, y + 33, 14, '#ffffff');
  // Feats
  text(ctx, `★ ${world.feats.length}/20 feats`, 1080, y + 22, 13, '#ffd166', 'right');
  text(ctx, `harvested ${world.stats.harvested} · orders ${world.stats.ordersDone}`, 1080, y + 44, 11, 'rgba(255,255,255,0.7)', 'right');
  // Upgrades + mute buttons
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, 1100, y + 12, 84, 40, 10);
  ctx.fill();
  text(ctx, 'Upgrades', 1142, y + 33, 13, COLORS.ink, 'center');
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, 1192, y + 12, 72, 40, 10);
  ctx.fill();
  text(ctx, ui.muted ? 'Muted' : 'Sound ♪', 1228, y + 33, 13, COLORS.ink, 'center');
}

// ---- overlays ----

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,10,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, 240, 120, 800, 420, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 4;
  roundRect(ctx, 240, 120, 800, 420, 18);
  ctx.stroke();
  text(ctx, FAIR_TITLE, 640, 190, 64, COLORS.ink, 'center');
  text(ctx, GARDEN_NAME, 640, 240, 22, '#b4762a', 'center');
  text(ctx, FAIR_LINE, 640, 272, 15, COLORS.muted, 'center');
  text(ctx, 'Plant seeds · water daily · harvest ripe crops · sell at the stall.', 640, 320, 16, COLORS.ink, 'center');
  text(ctx, 'Fill the regulars\' orders before the Frost Fair on Day 7.', 640, 348, 16, COLORS.ink, 'center');
  text(ctx, 'Mouse: click a bed to plant / water / harvest. Keys 1-9 pick seeds,', 640, 392, 14, COLORS.muted, 'center');
  text(ctx, 'C watering can · H harvest hand · X hoe · Space ends the day.', 640, 416, 14, COLORS.muted, 'center');
  ctx.fillStyle = COLORS.green;
  roundRect(ctx, 490, 440, 300, 56, 12);
  ctx.fill();
  text(ctx, 'START GARDENING ▶', 640, 469, 20, '#ffffff', 'center');
  text(ctx, 'A complete gardening game — beds, watering can, seed & harvest', 640, 522, 12, 'rgba(255,255,255,0.8)', 'center');
}

function drawFair(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,10,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Bunting
  for (let i = 0; i < 24; i += 1) {
    ctx.fillStyle = ['#e2483d', '#ffd166', '#58b368', '#3fa7d6'][i % 4];
    const x = 40 + i * 52;
    const y = 60 + Math.sin(i * 0.9) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 24, y);
    ctx.lineTo(x + 12, y + 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, 280, 130, 720, 420, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 4;
  roundRect(ctx, 280, 130, 720, 420, 18);
  ctx.stroke();
  text(ctx, '❄ THE FROST FAIR ❄', 640, 190, 40, COLORS.ink, 'center');
  text(ctx, 'Your week at Nenek\'s Rooftop Garden is done!', 640, 232, 16, COLORS.muted, 'center');
  const rows = [
    [`Coins in hand`, `${world.coins}c`],
    [`Crops harvested`, `${world.stats.harvested}`],
    [`Orders filled`, `${world.stats.ordersDone}`],
    [`Feats earned`, `${world.feats.length} / 20`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 290 + i * 36, 17, COLORS.ink);
    text(ctx, value, 860, 290 + i * 36, 17, COLORS.ink, 'right');
  });
  text(ctx, `FINAL SCORE: ${world.fairScore}`, 640, 452, 30, '#b4762a', 'center');
  const verdict = world.fairScore >= 500 ? 'Grand Gardener of the Rooftop!' : world.fairScore >= 300 ? 'A fine harvest — the street eats well.' : 'A modest harvest — next week, water daily!';
  text(ctx, verdict, 640, 490, 15, COLORS.muted, 'center');
  ctx.fillStyle = COLORS.green;
  roundRect(ctx, 490, 508, 300, 40, 10);
  ctx.fill();
  text(ctx, 'PLAY AGAIN (R)', 640, 529, 16, '#ffffff', 'center');
}

function drawUpgrades(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,10,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, 290, 70, 700, 560, 16);
  ctx.fill();
  text(ctx, 'STALL UPGRADES — 8 refits for the rooftop', 640, 110, 22, COLORS.ink, 'center');
  text(ctx, `You have ${world.coins} coins`, 640, 138, 14, COLORS.muted, 'center');
  UPGRADES.forEach((u, i) => {
    const y = 160 + i * 54;
    const owned = hasUpgrade(world, u.id);
    ctx.fillStyle = owned ? '#e8f5e9' : '#ffffff';
    roundRect(ctx, 310, y, 660, 46, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    roundRect(ctx, 310, y, 660, 46, 8);
    ctx.stroke();
    text(ctx, u.name, 326, y + 14, 15, COLORS.ink);
    text(ctx, u.desc, 326, y + 32, 12, COLORS.muted);
    ctx.fillStyle = owned ? COLORS.green : COLORS.gold;
    roundRect(ctx, 860, y + 8, 96, 30, 8);
    ctx.fill();
    text(ctx, owned ? 'OWNED ✓' : `${u.cost}c — BUY`, 908, y + 24, 13, owned ? '#ffffff' : COLORS.ink, 'center');
  });
  text(ctx, 'Click outside the panel or press U to close', 640, 606, 13, COLORS.muted, 'center');
}

// ---- main draw ----

export function drawGame(ctx, world, ui) {
  ctx.save();
  drawSky(ctx, world);
  drawBeds(ctx, world, ui);
  drawHUD(ctx, world);
  drawTools(ctx, world);
  drawSeeds(ctx, world);
  drawBasket(ctx, world);
  drawOrders(ctx, world);
  drawBottom(ctx, world, ui);
  // Watering-can cursor follows the mouse over the beds
  if (!world.over && !ui.showUpgrades && ui.mouse && world.tool === TOOL_CAN && ui.mouse.x < LAYOUT.sideX && ui.mouse.y > LAYOUT.hudH) {
    drawCan(ctx, ui.mouse.x + 10, ui.mouse.y - 6, 1.1);
  }
  if (ui.showUpgrades) drawUpgrades(ctx, world);
  if (world.over) drawFair(ctx, world);
  else if (ui.title) drawTitle(ctx, world);
  ctx.restore();
}

// ---- hit zones (single source of truth for input.js) ----

export function hitZones(world, ui) {
  const zones = [];
  if (world.over) {
    zones.push({ id: 'restart', x: 490, y: 508, w: 300, h: 40 });
    return zones;
  }
  if (ui.title) {
    zones.push({ id: 'dismiss-title', x: 0, y: 0, w: VIEW.width, h: VIEW.height });
    return zones;
  }
  if (ui.showUpgrades) {
    UPGRADES.forEach((u, i) => {
      zones.push({ id: 'buy-upgrade', data: u.id, x: 860, y: 168 + i * 54, w: 96, h: 30 });
    });
    zones.push({ id: 'close-upgrades', x: 0, y: 0, w: VIEW.width, h: VIEW.height });
    return zones;
  }
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    zones.push({ id: 'plot', data: i, x: r.x, y: r.y, w: r.w, h: r.h });
  }
  const tools = [TOOL_CAN, TOOL_HAND, TOOL_HOE];
  const w = (LAYOUT.sideW - 16) / 3;
  tools.forEach((t, i) => {
    zones.push({ id: 'tool', data: t, x: LAYOUT.sideX + i * (w + 8), y: LAYOUT.toolsY, w, h: LAYOUT.toolsH });
  });
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    zones.push({
      id: 'seed', data: crop.id,
      x: LAYOUT.sideX + col * 128, y: LAYOUT.seedsY + row * 70, w: 120, h: 62,
    });
  });
  zones.push({ id: 'sell-all', x: LAYOUT.sideX + LAYOUT.sideW - 96, y: LAYOUT.basketY + 8, w: 84, h: 30 });
  world.orders.forEach((order, i) => {
    zones.push({ id: 'order', data: i, x: LAYOUT.sideX, y: LAYOUT.ordersY + i * 38, w: LAYOUT.sideW, h: 32 });
  });
  zones.push({ id: 'end-day', x: 16, y: LAYOUT.bottomY + 12, w: 150, h: 40 });
  zones.push({ id: 'upgrades', x: 1100, y: LAYOUT.bottomY + 12, w: 84, h: 40 });
  zones.push({ id: 'mute', x: 1192, y: LAYOUT.bottomY + 12, w: 72, h: 40 });
  return zones;
}
