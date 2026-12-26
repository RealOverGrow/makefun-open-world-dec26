// GIANTBACK world data. The whole country is built on the back of a sleeping
// giant, one district per rib. Twelve districts, three named landmarks in
// each (36 landmarks), one bell-tower per district (12 bells), and an errand
// generator of 12 named givers x 12 burdens = 144 possible errands. Every
// count in the title is computed from these tables, never typed by hand.

export const WORLD_W = 2600;
export const WORLD_H = 1700;

// name, ground colour, accent, the limb that stirs when its bell rings
export const DISTRICTS = [
  ['Ribcage Flats', '#7fa653', '#e8d98a', 'left shoulder'],
  ['Knuckle Hills', '#8a9a4e', '#d9b26a', 'left thumb'],
  ['Elbow Fen', '#5e8f6b', '#bfe3c0', 'left elbow'],
  ['Shoulderpine', '#4e7d52', '#f0e0a0', 'neck'],
  ['Bellybutton Basin', '#a8a04e', '#f4e6b0', 'belly'],
  ['Sternum Steps', '#9c8a5a', '#e8d0a0', 'chest'],
  ['Armpit Hollow', '#6b8f57', '#d8e8a8', 'right armpit'],
  ['Wristwatch Downs', '#7d9455', '#f0d488', 'right wrist'],
  ['Hipbone Heath', '#93a24f', '#e6d492', 'left hip'],
  ['Kneecap Quarry', '#8f8558', '#e0cfa2', 'left knee'],
  ['Ankle Orchard', '#5f925f', '#cdebb2', 'right ankle'],
  ['Toenail Cliffs', '#7a7f5e', '#e8dcb4', 'right big toe'],
];

const LANDMARK_KINDS = [
  ['Bell-Tower', 'tower'],
  ['Salt Market', 'market'],
  ['Snore Shrine', 'shrine'],
];

// 36 landmarks: every district holds one tower, one market, one shrine,
// each with its own name so the objective line can always name a real place.
const LANDMARK_NAMES = [
  'First Rib Bell', 'Marrow Market', 'Doze Shrine',
  'Knuckle Bell', 'Callus Market', 'Dream Shrine',
  'Elbow Bell', 'Fenlight Market', 'Mumble Shrine',
  'Pinecollar Bell', 'Needle Market', 'Yawn Shrine',
  'Navel Bell', 'Lint Market', 'Belly Shrine',
  'Sternum Bell', 'Breath Market', 'Heartbeat Shrine',
  'Hollow Bell', 'Warmth Market', 'Tickle Shrine',
  'Secondhand Bell', 'Minute Market', 'Snooze Shrine',
  'Hipbone Bell', 'Marrowfat Market', 'Roll Shrine',
  'Kneecap Bell', 'Gravel Market', 'Twitch Shrine',
  'Ankle Bell', 'Orchard Market', 'Stir Shrine',
  'Toenail Bell', 'Cliff Market', 'Last Dream Shrine',
];

// 12 errand givers, one per district, each with a trade and a temperament.
export const GIVERS = [
  ['Mara the Rib-Tuner', 'tunes ribs like piano strings'],
  ['Old Fenwick', 'sells bottled swamp light'],
  ['Sister Doze', 'keeps the shrines and the silence'],
  ['Pell the Cartwright', 'builds carts that roll uphill on Tuesdays'],
  ['Widow Lint', 'collects what the navel gathers'],
  ['Brother Breath', 'counts the giant\'s breaths for the town clock'],
  ['Auntie Warmth', 'runs the hollow\'s only soup stall'],
  ['Tick the Secondhand', 'repairs watches nobody winds'],
  ['Hob Hipbone', 'farms marrowfat on the heath'],
  ['Gravel Gertie', 'quarries kneecap stone'],
  ['Orchard Ansel', 'grafts apples onto ankle trees'],
  ['Cliff-Warden Rue', 'watches the toenail for avalanches'],
];

// 12 burdens an errand can ask you to carry across the back.
export const BURDENS = [
  'a jar of earwax candles', 'three snore-stones', 'a sack of rib-salt',
  'a bottled yawn', 'a clock that ticks backwards', 'a warm soup tureen',
  'a bundle of dream-wool', 'a crate of toenail clippings',
  'a ladder for a short giant', 'a bell-clapper in oilcloth',
  'a map of last night\'s roll', 'a pillow the size of a cart',
];

export const ERRAND_COUNT = GIVERS.length * BURDENS.length; // 144
export const LANDMARK_COUNT = DISTRICTS.length * LANDMARK_KINDS.length; // 36
export const BELL_COUNT = DISTRICTS.length; // 12

// Deterministic layout: district centres on a 4x3 grid over the back,
// landmarks placed at fixed offsets inside each district.
export function buildWorld() {
  const districts = DISTRICTS.map(([name, ground, accent, limb], i) => {
    const col = i % 4, row = (i / 4) | 0;
    return {
      i, name, ground, accent, limb,
      cx: 340 + col * 640, cy: 300 + row * 550,
      x: 40 + col * 640, y: 40 + row * 550, w: 620, h: 530,
    };
  });
  const landmarks = [];
  districts.forEach((d, di) => {
    LANDMARK_KINDS.forEach(([kindName, kind], ki) => {
      const off = [[-170, -130], [150, -60], [10, 150]][ki];
      landmarks.push({
        name: LANDMARK_NAMES[di * 3 + ki], kind, kindName, district: di,
        x: d.cx + off[0], y: d.cy + off[1],
      });
    });
  });
  const givers = GIVERS.map(([name, trade], i) => ({
    name, trade, district: i,
    x: districts[i].cx + 60, y: districts[i].cy + 40,
    homeX: districts[i].cx + 60, homeY: districts[i].cy + 40,
    phase: i * 1.7, mood: 'waiting',
  }));
  // Roads join neighbouring district centres; the river runs spine to toe.
  const roads = [];
  districts.forEach((d, i) => {
    if (i % 4 < 3) roads.push([d, districts[i + 1]]);
    if (i < 8) roads.push([d, districts[i + 4]]);
  });
  const river = [];
  for (let t = 0; t <= 20; t++) {
    river.push([180 + t * 112, 850 + Math.sin(t * 0.9) * 330]);
  }
  // Loose crates: the tilt made visible. They roll downhill every ring.
  const crates = [];
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 42; i++) {
    crates.push({ x: 120 + rnd() * (WORLD_W - 240), y: 120 + rnd() * (WORLD_H - 240), vx: 0, vy: 0, hue: rnd() });
  }
  // Trees and stones, fixed by the same seed so every run is the same back.
  const props = [];
  for (let i = 0; i < 260; i++) {
    props.push({ x: 60 + rnd() * (WORLD_W - 120), y: 60 + rnd() * (WORLD_H - 120), r: 9 + rnd() * 16, tree: rnd() < 0.72 });
  }
  return { districts, landmarks, givers, roads, river, crates, props };
}

// Errand n of the generator: giver and burden rotate independently, the
// destination is a landmark in a different district, reward scales with
// the walk. Pure function of n, so the 144 errands are real and repeatable.
export function errandAt(n, world) {
  const giver = world.givers[n % GIVERS.length];
  const burden = BURDENS[(n * 5 + ((n / GIVERS.length) | 0)) % BURDENS.length];
  const destDistrict = (giver.district + 1 + (n % 11)) % DISTRICTS.length;
  const dest = world.landmarks[destDistrict * 3 + (n % 3)];
  const dist = Math.hypot(dest.x - giver.x, dest.y - giver.y);
  return {
    n, giver, burden, dest,
    reward: 6 + Math.round(dist / 90),
    text: `${giver.name} asks: carry ${burden} to ${dest.name} (${world.districts[destDistrict].name}).`,
  };
}
