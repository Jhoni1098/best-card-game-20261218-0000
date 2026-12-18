// Bonsai Barons card pool. Four suits, each with a job:
//   Sun   - raw canopy power and Glory
//   Rain  - healing and drawing
//   Wind  - cheap tempo, sap refunds, tricks
//   Stone - shield, and Rooted cards that survive the clash
// A card is {id,name,suit,cost,power,kind,text,fx,rare}. fx keys are read by
// world.js when the card is played: heal, draw, sap, shield, glory, rooted,
// cut (shave the strongest rival card in the lane), copy (match your best
// card in the lane, +1), graft (+3 if the lane already holds 2+ of yours),
// compost (destroy your weakest card in the lane, heal 4).

export const SUITS = {
  sun:   { label: 'Sun',   color: '#c8432b', soft: '#f6d9c8', glyph: 'sun' },
  rain:  { label: 'Rain',  color: '#2456a6', soft: '#cfdef2', glyph: 'rain' },
  wind:  { label: 'Wind',  color: '#2e7d5b', soft: '#cfe8d8', glyph: 'wind' },
  stone: { label: 'Stone', color: '#6b4f9e', soft: '#e0d6f2', glyph: 'stone' },
};

const C = (id, name, suit, cost, power, kind, text, fx = {}, rare = 0) =>
  ({ id, name, suit, cost, power, kind, text, fx, rare });

export const POOL = [
  // Sun: canopy and Glory
  C('dawn-acorn', 'Dawn Acorn', 'sun', 1, 2, 'Sprout', 'A brave first leaf.'),
  C('amber-pollen', 'Amber Pollen', 'sun', 2, 3, 'Bloom', '+2 Glory when played.', { glory: 2 }),
  C('vermilion-maple', 'Vermilion Maple', 'sun', 3, 5, 'Tree', 'The league judges weep.'),
  C('solar-crown', 'Solar Crown', 'sun', 5, 8, 'Tree', '+3 Glory when played.', { glory: 3 }, 2),
  C('gilded-fig', 'Gilded Fig', 'sun', 4, 6, 'Tree', 'Draw 1 card.', { draw: 1 }, 1),
  C('ember-pear', 'Ember Pear', 'sun', 2, 4, 'Bloom', 'Warm to the touch.'),
  // Rain: mend and draw
  C('first-shower', 'First Shower', 'rain', 1, 1, 'Sprout', 'Heal 2 Heartwood.', { heal: 2 }),
  C('willow-ledger', 'Willow Ledger', 'rain', 2, 2, 'Bloom', 'Draw 1 card.', { draw: 1 }),
  C('monsoon-ledger', 'Monsoon Ledger', 'rain', 3, 3, 'Bloom', 'Draw 2 cards.', { draw: 2 }, 1),
  C('pond-mirror', 'Pond Mirror', 'rain', 3, 5, 'Tree', 'Heal 3 Heartwood.', { heal: 3 }),
  C('silver-birch', 'Silver Birch', 'rain', 4, 6, 'Tree', 'Heal 2, draw 1.', { heal: 2, draw: 1 }, 1),
  C('dew-collector', 'Dew Collector', 'rain', 1, 2, 'Sprout', 'Gain 1 Sap.', { sap: 1 }),
  // Wind: tempo and tricks
  C('paper-kite', 'Paper Kite', 'wind', 1, 2, 'Sprout', 'Gain 1 Sap.', { sap: 1 }),
  C('gust-sparrow', 'Gust Sparrow', 'wind', 2, 3, 'Bloom', 'Gain 1 Sap.', { sap: 1 }),
  C('frost-shears', 'Frost Shears', 'wind', 2, 1, 'Trick', 'Cut their strongest here by 3.', { cut: 3 }, 1),
  C('bee-envoy', 'Bee Envoy', 'wind', 3, 1, 'Trick', 'Copy your best card here, +1.', { copy: true }, 2),
  C('typhoon-pine', 'Typhoon Pine', 'wind', 5, 8, 'Tree', 'It leans, never falls.'),
  C('zephyr-bamboo', 'Zephyr Bamboo', 'wind', 3, 5, 'Tree', 'Draw 1 card.', { draw: 1 }),
  // Stone: shield and roots
  C('pebble-moss', 'Pebble Moss', 'stone', 1, 2, 'Sprout', 'Gain 2 Shield.', { shield: 2 }),
  C('rooted-juniper', 'Rooted Juniper', 'stone', 3, 4, 'Tree', 'Rooted: survives at half power.', { rooted: true }, 1),
  C('granite-plum', 'Granite Plum', 'stone', 4, 6, 'Tree', 'Gain 3 Shield.', { shield: 3 }),
  C('old-tortoise-pine', 'Old Tortoise Pine', 'stone', 6, 9, 'Tree', 'Rooted. Gain 2 Shield.', { rooted: true, shield: 2 }, 2),
  C('lantern-stone', 'Lantern Stone', 'stone', 2, 3, 'Bloom', 'Gain 2 Shield.', { shield: 2 }),
  C('moss-gate', 'Moss Gate', 'stone', 2, 4, 'Bloom', 'Nobody trims the Moss Gate.'),
  // Grafts and oddities (mostly drafted between matches)
  C('grafting-ribbon', 'Grafting Ribbon', 'wind', 2, 2, 'Trick', '+3 if 2+ of yours are here.', { graft: 3 }, 1),
  C('moon-prune', 'Moon Prune', 'rain', 2, 2, 'Trick', 'Compost your weakest here. Heal 4.', { compost: true }, 1),
  C('phoenix-graft', 'Phoenix Graft', 'sun', 6, 10, 'Tree', '+4 Glory when played.', { glory: 4 }, 2),
  C('glasshouse-orchid', 'Glasshouse Orchid', 'rain', 5, 7, 'Tree', 'Heal 4, draw 1.', { heal: 4, draw: 1 }, 2),
  C('ironwood-shogun', 'Ironwood Shogun', 'stone', 7, 12, 'Tree', 'Rooted. Gain 4 Shield.', { rooted: true, shield: 4 }, 2),
  C('hundred-petal', 'Hundred-Petal Queen', 'sun', 7, 11, 'Tree', '+5 Glory. Draw 1.', { glory: 5, draw: 1 }, 2),
];

export const byId = Object.fromEntries(POOL.map(c => [c.id, c]));

// The starting deck both gardeners share (30 cards). Drafted grafts are added
// to the player's copy between matches.
export const STARTER_DECK = [
  'dawn-acorn', 'dawn-acorn', 'amber-pollen', 'amber-pollen', 'ember-pear',
  'vermilion-maple', 'gilded-fig',
  'first-shower', 'first-shower', 'willow-ledger', 'willow-ledger',
  'pond-mirror', 'dew-collector', 'silver-birch',
  'paper-kite', 'paper-kite', 'gust-sparrow', 'gust-sparrow',
  'zephyr-bamboo', 'frost-shears',
  'pebble-moss', 'pebble-moss', 'lantern-stone', 'moss-gate',
  'rooted-juniper', 'granite-plum',
  'solar-crown', 'typhoon-pine', 'monsoon-ledger', 'grafting-ribbon',
];

export const GROVES = [
  { name: 'Dawn Terrace', sub: 'sun-warmed tiles', tint: '#f3e2c7' },
  { name: 'Rain Court', sub: 'the dripping eaves', tint: '#d7e4f2' },
  { name: 'Stone Steps', sub: 'moss and patience', tint: '#e2d9f0' },
];

// The Pruning League ladder. skill drives AI lookahead and mistake rate;
// favor is the suit the rival's deck leans into (shown as their Forecast).
export const RIVALS = [
  { name: 'Pippa Sprout', title: 'Novice of the Watering Can', life: 20, skill: 0.35, favor: 'rain',  hue: '#2e7d5b', face: 'sprout', taunt: 'I watered these myself!' },
  { name: 'Baron Bramble', title: 'Lord of the Overgrown Hedge', life: 22, skill: 0.55, favor: 'stone', hue: '#6b4f9e', face: 'bramble', taunt: 'My hedge has never lost.' },
  { name: 'Madame Monsoon', title: 'Keeper of the Rain Court', life: 24, skill: 0.7, favor: 'rain', hue: '#2456a6', face: 'monsoon', taunt: 'Darling, it is about to pour.' },
  { name: 'General Gust', title: 'The Typhoon Gardener', life: 26, skill: 0.85, favor: 'wind', hue: '#1f7a6d', face: 'gust', taunt: 'Hold onto your leaves.' },
  { name: 'The Vermilion Shogun', title: 'Champion of the Pruning League', life: 30, skill: 1, favor: 'sun', hue: '#c8432b', face: 'shogun', taunt: 'One cut decides everything.' },
];

export const SEASONS = ['Early Spring', 'Blossom Week', 'Long Rains', 'High Summer', 'Cicada Days', 'First Amber', 'Harvest Moon', 'Late Autumn', 'First Frost', 'Deep Winter'];
