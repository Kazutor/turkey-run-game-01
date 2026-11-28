// Every tuning number, stage and theme in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Three escape routes share one engine: each variant
// is a theme + obstacle mix + speed profile, picked by ?variant=a|b|c or keys 1/2/3.

export const FIELD = { width: 1280, height: 720, groundY: 606 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scrolling per metre of escape distance. */
export const PX_PER_METRE = 25;

/** How far Pip must run to reach the woods and be free. */
export const ESCAPE_DISTANCE = 1500;

export const TURKEY = {
  x: 300,
  width: 66,
  height: 74,
  slideWidth: 92,
  slideHeight: 38,
  jumpVelocity: 1200,
  gravity: 3000,
  /** Seconds a slide lasts once started: long enough to outlast a carving knife passing over. */
  slideTime: 0.85,
  /** Seconds of mercy after a hit, during which no new hit lands. */
  invulnerable: 1.4,
};

export const FARMER = {
  /** Gap in metres when a run starts: the farmer is that far behind Pip. */
  startGap: 220,
  /** Metres the farmer gains on every stumble. */
  stumbleGain: 60,
  /** Metres the farmer gains when Pip wades through mud. */
  mudGain: 25,
  /** Metres of gap Pip wins back per clean second of running. */
  cleanRecovery: 9,
  /** Largest gap the meter ever shows. */
  maxGap: 300,
};

export const LIVES = 3;

export const DASH = {
  /** Speed multiplier while dashing. */
  boost: 1.55,
  /** Seconds of dash a full meter buys. */
  seconds: 0.55,
  /** Meter drained per second of dash. */
  drain: 100,
  /** Meter regained per second of clean running. */
  regen: 16,
};

export const CORN = { points: 10, goldenPoints: 25, size: 26 };

/** v2: Rex the farm dog. He runs in from the right and chases Pip: jump him
 * like any other hazard, but he closes faster than the scroll, so the pilot
 * (and the player) must jump earlier. First appearance late in stage 0. */
export const DOG = {
  width: 84, height: 52,
  /** Extra px/s Rex gains on the scroll speed: he is visibly faster than the farm. */
  chaseSpeed: 110,
  /** Distance (m) of the first dog; then one every 11–16 s. */
  firstAt: 300, intervalMin: 11, intervalMax: 16,
};

/** v2: power-ups. The feather blocks one stumble; the chilli is 3 s of fire. */
export const POWERUP = {
  shieldEveryMin: 22, shieldEveryMax: 30,
  chiliEveryMin: 18, chiliEveryMax: 26,
  chiliSeconds: 3,
  /** Metres of farmer gap a chilli buys on pickup. */
  chiliGap: 15,
};

/** v2: combo scoring. Corn in a row without a hit builds a multiplier. */
export const COMBO = {
  /** Seconds without a pickup before the combo drops. */
  window: 4,
  /** Pickups per multiplier step (x2 at 5, x3 at 10, x4 at 15). */
  step: 5, maxMult: 4,
};

/** v2: the final sprint — the last 150 m run faster and the farmer closes in. */
export const FINAL_SPRINT_AT = 1350;
export const FINAL_SPRINT_BOOST = 1.1;

/** Seconds of play per stage; the last stage ends at the woods gate. */
export const STAGE_LENGTH = 500;

/** Pixels between spawned hazards: the gap is set from the speed, so the
 * distance between hazards stays fair as the run gets faster. */
export const SPAWN_SPACING = 620;

/** How many obstacles can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';

/**
 * The three escape routes. Each one names its own title, palette, stage names,
 * obstacle mix and speed curve, so the same engine plays three different games.
 * obstacle weights are [hay, fence, pumpkin, oven, knife, mud].
 */
export const VARIANTS = {
  a: {
    id: 'a',
    key: '1',
    title: 'GOBBLE DASH',
    subtitle: '1,500m to the woods — outrun Farmer Bram!',
    tagline: 'Jump the hay. Slide the knives. Beat the oven.',
    pickup: 'corn',
    baseSpeed: 420,
    speedPerStage: 70,
    maxSpeed: 660,
    weights: [3, 3, 2, 2, 2, 1],
    stages: ['THE FARMYARD', 'THE BARN', 'THE KITCHEN', 'THE WOODS'],
    palette: {
      skyTop: '#f9c86b', skyBottom: '#ffe9b0', sun: '#fff3c4',
      hillFar: '#a8c46a', hillNear: '#7fae4c', ground: '#c98f4e', groundTop: '#8a5a2b',
      tree: '#5d7a2e', treeTrunk: '#6b4423', fence: '#8a5a2b',
      panel: '#2b1d12', panelEdge: '#f2c94c', text: '#fff6e0', muted: '#d8b98a',
      accent: '#e5534b', gold: '#f2c94c',
    },
  },
  b: {
    id: 'b',
    key: '2',
    title: 'MIDNIGHT GOBBLE',
    subtitle: 'Sneak past Farmer Bram by lantern-light.',
    tagline: 'Hide in the hay. Slide the knives. Vanish into the dark.',
    pickup: 'corn',
    baseSpeed: 360,
    speedPerStage: 60,
    maxSpeed: 560,
    weights: [2, 2, 1, 2, 4, 1],
    stages: ['MOONLIT YARD', 'THE DARK BARN', 'THE DARK KITCHEN', 'THE WOODS'],
    palette: {
      skyTop: '#10162e', skyBottom: '#2c3a5e', sun: '#f4ead0',
      hillFar: '#232c4a', hillNear: '#1a2238', ground: '#3a2f28', groundTop: '#241c16',
      tree: '#16213a', treeTrunk: '#0f1526', fence: '#4a3826',
      panel: '#0d1226', panelEdge: '#f2c94c', text: '#f2ead8', muted: '#9aa5c4',
      accent: '#ff9d5c', gold: '#f2c94c',
    },
  },
  c: {
    id: 'c',
    key: '3',
    title: 'OVEN BREAK',
    subtitle: 'Outrun the roast — 1,500m through the kitchen!',
    tagline: 'Leap the ovens. Slide the knives. Never stop running.',
    pickup: 'cranberry',
    baseSpeed: 480,
    speedPerStage: 80,
    maxSpeed: 720,
    weights: [1, 1, 1, 4, 4, 1],
    stages: ['STOVETOP ROW', 'THE PANTRY', 'OVEN ALLEY', 'THE BACK DOOR'],
    palette: {
      skyTop: '#8a2f16', skyBottom: '#d2691e', sun: '#ffd27a',
      hillFar: '#6e2413', hillNear: '#571d10', ground: '#7a3b22', groundTop: '#4a2412',
      tree: '#3f1a0c', treeTrunk: '#2c1208', fence: '#5a2c14',
      panel: '#2b1208', panelEdge: '#ffb347', text: '#fff1d6', muted: '#e8a06a',
      accent: '#ff5c39', gold: '#ffb347',
    },
  },
};

/** The route the game opens on: the duel-test winner, set after the variants are compared. */
export const DEFAULT_VARIANT = 'a';
