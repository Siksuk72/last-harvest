// LAST HARVEST — Nenek's Rooftop Garden: the menu, the days and the look.
// One rooftop garden, one last week before the Frost Fair: grow, sell, and
// feed the street's six regulars before winter closes the beds.
// 7 days, 12 crops, 8 upgrades, 20 feats, 6 regulars, 3 beds, 18 plots.

export const VIEW = { width: 1280, height: 720 };

export const COLORS = {
  skyTop: '#8ec9ee',
  skyBottom: '#d8f0c8',
  grass: '#7fae56',
  grassDark: '#6a9a48',
  soil: '#6b4423',
  soilDark: '#54341a',
  soilWet: '#4a2f16',
  bedEdge: '#8a5a2e',
  wood: '#a0714a',
  woodDark: '#7d5636',
  paper: '#fdf6e3',
  paperEdge: '#d9c39a',
  ink: '#2b2118',
  muted: '#8a7a68',
  red: '#e2483d',
  amber: '#f5a623',
  gold: '#ffd166',
  green: '#58b368',
  greenDark: '#2f7d46',
  cream: '#fff3d6',
  water: '#3fa7d6',
  waterDark: '#1f7fb0',
  danger: '#ff5a4e',
  panel: '#fbf3df',
  panelEdge: '#cbb37e',
  shadow: 'rgba(43,33,24,0.25)',
};

export const DAYS_TOTAL = 7;
export const DAY_SECONDS = 75;
export const BEDS = 3;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;
export const START_COINS = 40;

/** Season of a day number (1-based). */
export function seasonOf(day) {
  if (day <= 2) return 'Spring';
  if (day <= 4) return 'Summer';
  if (day <= 6) return 'Autumn';
  return 'Winter';
}

export const SEASON_COLOR = {
  Spring: '#7ec850',
  Summer: '#f5a623',
  Autumn: '#d97b2f',
  Winter: '#7fb3d5',
};

/** Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 flowering, 5 ripe. */
export const STAGE_NAMES = ['Empty', 'Seed', 'Sprout', 'Growing', 'Flowering', 'Ripe'];

/**
 * A crop: how many watered days it needs to ripen, what its seed costs, what
 * one harvest sells for, which season pays it best, and how it is drawn.
 * shape: round | tall | root | flower | vine | pod
 */
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', short: 'Lettuce', growDays: 2, seedCost: 3, sell: 7, season: 'Spring', color: '#7ec850', leaf: '#4e9a3d', shape: 'leafy' },
  { id: 'carrot', name: 'Carrot', short: 'Carrot', growDays: 2, seedCost: 3, sell: 8, season: 'Spring', color: '#f58220', leaf: '#58b368', shape: 'root' },
  { id: 'strawberry', name: 'Strawberry', short: 'Strawb.', growDays: 2, seedCost: 5, sell: 12, season: 'Spring', color: '#e2483d', leaf: '#2f7d46', shape: 'round' },
  { id: 'tomato', name: 'Tomato', short: 'Tomato', growDays: 3, seedCost: 4, sell: 11, season: 'Summer', color: '#e2483d', leaf: '#2f7d46', shape: 'round' },
  { id: 'chili', name: 'Chili', short: 'Chili', growDays: 3, seedCost: 4, sell: 12, season: 'Summer', color: '#d92b1f', leaf: '#2f7d46', shape: 'pod' },
  { id: 'corn', name: 'Corn', short: 'Corn', growDays: 3, seedCost: 5, sell: 14, season: 'Summer', color: '#ffd166', leaf: '#4e9a3d', shape: 'tall' },
  { id: 'bean', name: 'Bean', short: 'Bean', growDays: 3, seedCost: 4, sell: 11, season: 'Summer', color: '#58b368', leaf: '#2f7d46', shape: 'vine' },
  { id: 'eggplant', name: 'Eggplant', short: 'Eggpl.', growDays: 4, seedCost: 6, sell: 16, season: 'Autumn', color: '#7b4ba8', leaf: '#2f7d46', shape: 'round' },
  { id: 'pumpkin', name: 'Pumpkin', short: 'Pumpkin', growDays: 4, seedCost: 7, sell: 20, season: 'Autumn', color: '#f58220', leaf: '#2f7d46', shape: 'round' },
  { id: 'potato', name: 'Potato', short: 'Potato', growDays: 3, seedCost: 4, sell: 10, season: 'Autumn', color: '#c89b6a', leaf: '#58b368', shape: 'root' },
  { id: 'sunflower', name: 'Sunflower', short: 'Sunfl.', growDays: 4, seedCost: 6, sell: 18, season: 'Autumn', color: '#ffd166', leaf: '#4e9a3d', shape: 'flower' },
  { id: 'watermelon', name: 'Watermelon', short: 'Waterm.', growDays: 4, seedCost: 8, sell: 24, season: 'Summer', color: '#2f9e44', leaf: '#2f7d46', shape: 'round' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** The six regulars who order from the market stall, each with a story. */
export const REGULARS = [
  { id: 'sari', name: 'Mbak Sari', story: 'Buys for her warung; pays extra for tomatoes.', likes: 'tomato' },
  { id: 'darto', name: 'Pak Darto', story: 'Retired porter; grows nothing, eats everything.', likes: 'corn' },
  { id: 'lina', name: 'Lina', story: 'Art student; paints the sunflowers, eats the rest.', likes: 'sunflower' },
  { id: 'upi', name: 'Bang Upi', story: 'Night-shift driver; chili keeps him awake.', likes: 'chili' },
  { id: 'ratna', name: 'Bu Ratna', story: 'Bakes pumpkin pie every Autumn without fail.', likes: 'pumpkin' },
  { id: 'dimas', name: 'Dimas', story: 'Ten years old; trades marbles for strawberries.', likes: 'strawberry' },
];

/** Upgrades sold at the stall. `effect` is read by world.js. */
export const UPGRADES = [
  { id: 'bigcan', name: 'Big Watering Can', cost: 60, desc: 'Each watering fills a plot twice as much.' },
  { id: 'fertilizer', name: 'Fertilizer Sack', cost: 50, desc: 'Watered crops grow one extra stage each day.' },
  { id: 'scarecrow', name: 'Scarecrow Budi', cost: 40, desc: 'Aphids never settle on your beds again.' },
  { id: 'drip', name: 'Drip Lines', cost: 90, desc: 'Every plot starts each morning watered.' },
  { id: 'greenhouse', name: 'Greenhouse Glass', cost: 120, desc: 'Harvests sell for 25% more, any season.' },
  { id: 'compost', name: 'Compost Bin', cost: 35, desc: 'Every harvest yields one extra crop.' },
  { id: 'pouch', name: 'Seed Pouch', cost: 45, desc: 'All seeds cost 25% less from now on.' },
  { id: 'trowel', name: 'Golden Trowel', cost: 150, desc: 'Regulars pay double for their orders.' },
];

export const WEATHERS = ['sunny', 'cloudy', 'rain', 'storm'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', storm: 'Storm' };

/** Daily coin quota the fair committee expects (rises through the week). */
export const DAILY_QUOTA = [30, 45, 60, 80, 100, 120, 150];

/** Feats: id, name, and a short line. Checks live in world.js. */
export const FEATS = [
  { id: 'first-seed', name: 'First Seed', desc: 'Plant your first seed.' },
  { id: 'first-water', name: 'First Water', desc: 'Water a plot for the first time.' },
  { id: 'first-harvest', name: 'First Harvest', desc: 'Harvest your first ripe crop.' },
  { id: 'first-sale', name: 'First Sale', desc: 'Sell a harvest at the stall.' },
  { id: 'first-order', name: 'Regular Served', desc: 'Fill a regular\'s order.' },
  { id: 'ten-harvests', name: 'Ten Harvests', desc: 'Harvest 10 crops in one week.' },
  { id: 'all-beds', name: 'Full Beds', desc: 'Have all 18 plots planted at once.' },
  { id: 'pumpkin-king', name: 'Pumpkin King', desc: 'Harvest a ripe pumpkin.' },
  { id: 'watermelon', name: 'Melon Giant', desc: 'Harvest a ripe watermelon.' },
  { id: 'rain-day', name: 'Rain Day', desc: 'Let the rain water every bed.' },
  { id: 'pest-free', name: 'Pest Patrol', desc: 'Clear aphids off a plot.' },
  { id: 'rich-100', name: 'Hundred Coins', desc: 'Hold 100 coins at once.' },
  { id: 'rich-300', name: 'Market Baron', desc: 'Hold 300 coins at once.' },
  { id: 'quota-day', name: 'Quota Met', desc: 'Meet a day\'s coin quota.' },
  { id: 'three-orders', name: 'Street Favourite', desc: 'Fill 3 orders in one day.' },
  { id: 'all-crops', name: 'Full Basket', desc: 'Harvest 6 different crops.' },
  { id: 'upgrade', name: 'Tooled Up', desc: 'Buy your first upgrade.' },
  { id: 'seasonal', name: 'Season\'s Best', desc: 'Sell a crop in its best season.' },
  { id: 'fair-ready', name: 'Fair Ready', desc: 'Reach Day 7, the Frost Fair.' },
  { id: 'grand-harvest', name: 'Grand Harvest', desc: 'Earn 500 coins across the week.' },
];

export const FAIR_TITLE = 'LAST HARVEST';
export const GARDEN_NAME = "Nenek's Rooftop Garden";
export const FAIR_LINE = '7 days to the Frost Fair — 12 crops, 8 upgrades, 20 feats, 6 regulars';
