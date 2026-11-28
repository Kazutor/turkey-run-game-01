// The world: one fixed-step simulation of Pip's escape. Pip runs right at a
// fixed x while the farm scrolls left; the farmer chases from behind on a gap
// meter; six hazards (hay, fence, pumpkin, oven, carving knife, mud) spawn in
// stage patterns; corn (or cranberries) pays points and buys a little gap.
// Three lives: a hit costs one and lets the farmer gain; gap 0, or lives 0,
// means CAUGHT. Reaching 1,500m means ESCAPED. Nothing here draws or listens.

import {
  COMBO, CORN, DASH, DOG, ESCAPE_DISTANCE, FARMER, FIELD, FINAL_SPRINT_AT,
  FINAL_SPRINT_BOOST, LIVES, POOL_SIZE, POWERUP, PX_PER_METRE, SPAWN_SPACING,
  STAGE_LENGTH, STEP, TURKEY, VARIANTS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_PICKUP = 16;
export const EVENT_SHIELD = 32;
export const EVENT_CHILI = 64;
export const EVENT_DOG = 128;
export const EVENT_BLOCK = 256;

export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_MUD = 'mud';
export const KIND_DOG = 'dog';
export const KINDS = [KIND_HAY, KIND_FENCE, KIND_PUMPKIN, KIND_OVEN, KIND_KNIFE, KIND_MUD];

/** Size and behaviour of each hazard: jumpable ones are leapt, the knife is slid under. */
const HAZARD = {
  [KIND_HAY]: { w: 78, h: 62, jump: true },
  [KIND_FENCE]: { w: 56, h: 78, jump: true },
  [KIND_PUMPKIN]: { w: 58, h: 50, jump: true },
  [KIND_OVEN]: { w: 118, h: 118, jump: true },
  [KIND_KNIFE]: { w: 96, h: 26, jump: false },
  [KIND_MUD]: { w: 130, h: 16, jump: false, soft: true },
  /** Rex: jumpable, but he runs at the scroll speed PLUS his chase speed. */
  [KIND_DOG]: { w: DOG.width, h: DOG.height, jump: true },
};

/** Pickup types: corn pays points, the feather is a shield, the chilli is speed. */
export const PTYPE_CORN = 'corn';
export const PTYPE_SHIELD = 'shield';
export const PTYPE_CHILI = 'chili';

function blankObstacle() {
  return { active: false, kind: KIND_HAY, x: 0, y: 0, w: 0, h: 0, passed: false, spin: 0, chase: 0 };
}

function blankPickup() {
  return { active: false, golden: false, ptype: PTYPE_CORN, x: 0, y: 0, taken: false };
}

function blankPopup() {
  return { active: false, x: 0, y: 0, text: '', color: '#fff6e0', t: 0, ttl: 1.2 };
}

export function createWorld(random, variantId) {
  const variant = VARIANTS[variantId] ?? VARIANTS.a;
  const obstacles = Array.from({ length: POOL_SIZE }, blankObstacle);
  const pickups = Array.from({ length: POOL_SIZE }, blankPickup);
  const popups = Array.from({ length: 12 }, blankPopup);

  const state = {
    variantId: variant.id,
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    farmerGap: FARMER.startGap,
    speed: variant.baseSpeed,
    dashMeter: 100,
    dashing: false,
    stage: 0,
    stageFlash: 0,
    over: false,
    escaped: false,
    caughtReason: '',
    // v2: feather shield (one free hit), chilli boost, combo multiplier.
    shield: false,
    chiliLeft: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    shake: 0,
    dogFlash: 0,
    sprintFlash: 0,
    sprintShown: false,
    player: {
      x: TURKEY.x, y: FIELD.groundY - TURKEY.height, vy: 0,
      onGround: true, sliding: false, slideLeft: 0, invulnerable: 0,
      runPhase: 0, dashLeft: 0, mudLeft: 0,
    },
    obstacles,
    pickups,
    popups,
  };

  let spawnIn = 0.9;
  let pickupIn = 0.7;
  let dogIn = 6;
  let shieldIn = 14;
  let chiliIn = 10;
  let spawnCount = 0;

  function popup(x, y, text, color) {
    const slot = popups.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.text = text;
    slot.color = color ?? '#fff6e0';
    slot.t = 0;
    slot.ttl = 1.2;
  }

  function stageOf(distance) {
    return Math.min(3, Math.floor(distance / STAGE_LENGTH));
  }

  function speedFor(stage) {
    return Math.min(variant.maxSpeed, variant.baseSpeed + variant.speedPerStage * stage);
  }

  function spawnIntervalFor(stage) {
    // The time between hazards, from the speed: hazards stay ~SPAWN_SPACING
    // apart in pixels whatever the stage, so a jump always has room to land.
    return Math.max(0.5, Math.min(1.5, SPAWN_SPACING / speedFor(stage)));
  }

  function spawnObstacle() {
    const kind = random.weighted(KINDS, variant.weights);
    const spec = HAZARD[kind];
    const slot = obstacles.find((o) => !o.active);
    if (!slot) return;
    slot.active = true;
    slot.kind = kind;
    slot.w = spec.w;
    slot.h = spec.h;
    slot.x = FIELD.width + 40;
    slot.y = kind === KIND_KNIFE
      ? FIELD.groundY - TURKEY.height - 6
      : FIELD.groundY - spec.h;
    if (kind === KIND_MUD) slot.y = FIELD.groundY - spec.h;
    slot.passed = false;
    slot.spin = random.range(0, Math.PI * 2);
    spawnCount += 1;
    // A knife never spawns alone on top of a jumpable hazard: keep the pair readable.
    if (kind === KIND_KNIFE && random.next() < 0.5) spawnIn = Math.max(spawnIn, 0.55);
  }

  function spawnPickup() {
    const slot = pickups.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.ptype = PTYPE_CORN;
    slot.golden = random.next() < 0.18;
    slot.taken = false;
    slot.x = FIELD.width + 40;
    // Corn floats at jump-apex height or at ground level, in runs of one to three.
    const high = random.next() < 0.45;
    slot.y = high ? FIELD.groundY - 190 : FIELD.groundY - 46;
    if (random.next() < 0.4) {
      const next = pickups.find((p) => !p.active);
      if (next) {
        next.active = true;
        next.ptype = PTYPE_CORN;
        next.golden = false;
        next.taken = false;
        next.x = slot.x + 52;
        next.y = slot.y;
      }
    }
  }

  /**
   * Rex the farm dog: runs in from the right faster than the scroll and chases
   * Pip's heels. Never spawns on top of another hazard, so the jump stays fair.
   */
  function spawnDog() {
    if (obstacles.some((o) => o.active && o.x > FIELD.width - 260)) return false;
    const slot = obstacles.find((o) => !o.active);
    if (!slot) return false;
    slot.active = true;
    slot.kind = KIND_DOG;
    slot.w = DOG.width;
    slot.h = DOG.height;
    slot.x = FIELD.width + 60;
    slot.y = FIELD.groundY - DOG.height;
    slot.passed = false;
    slot.spin = 0;
    slot.chase = DOG.chaseSpeed;
    state.dogFlash = 1.6;
    // Rex gets a clear lane: the next hazard waits, so the jump stays fair.
    spawnIn = Math.max(spawnIn, 1.4);
    return true;
  }

  /** A feather (shield) or a chilli (speed) floats in, high or low like corn. */
  function spawnPowerup(ptype) {
    const slot = pickups.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.ptype = ptype;
    slot.golden = false;
    slot.taken = false;
    slot.x = FIELD.width + 40;
    slot.y = random.next() < 0.45 ? FIELD.groundY - 190 : FIELD.groundY - 46;
  }

  function playerBox() {
    const p = state.player;
    if (p.sliding) {
      return {
        x: p.x - 8, y: FIELD.groundY - TURKEY.slideHeight,
        w: TURKEY.slideWidth, h: TURKEY.slideHeight,
      };
    }
    return { x: p.x, y: p.y, w: TURKEY.width, h: TURKEY.height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function stumble(events) {
    const p = state.player;
    if (p.invulnerable > 0) return events;
    // v2: a feather shield eats the hit instead of a life — no farmer gain,
    // no combo loss beyond the scare. The shield is gone either way.
    if (state.shield) {
      state.shield = false;
      state.combo = 0;
      state.comboTimer = 0;
      state.multiplier = 1;
      p.invulnerable = TURKEY.invulnerable;
      p.mudLeft = 0;
      popup(p.x + 30, p.y - 20, 'SHIELD SAVED YOU!', '#9ed06a');
      return events | EVENT_BLOCK;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.shake = 0.4;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.stumbleGain);
    p.invulnerable = TURKEY.invulnerable;
    p.mudLeft = 0;
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.over = true;
      state.escaped = false;
      state.caughtReason = state.farmerGap <= 0
        ? 'Farmer Bram caught up with you.'
        : 'Three stumbles — and the farmer was waiting.';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.farmerGap = FARMER.startGap;
    state.speed = variant.baseSpeed;
    state.dashMeter = 100;
    state.dashing = false;
    state.stage = 0;
    state.stageFlash = 0;
    state.over = false;
    state.escaped = false;
    state.caughtReason = '';
    state.shield = false;
    state.chiliLeft = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.shake = 0;
    state.dogFlash = 0;
    state.sprintFlash = 0;
    state.sprintShown = false;
    const p = state.player;
    p.y = FIELD.groundY - TURKEY.height;
    p.vy = 0;
    p.onGround = true;
    p.sliding = false;
    p.slideLeft = 0;
    p.invulnerable = 0;
    p.runPhase = 0;
    p.dashLeft = 0;
    p.mudLeft = 0;
    for (const o of obstacles) o.active = false;
    for (const p2 of pickups) p2.active = false;
    for (const pp of popups) pp.active = false;
    spawnIn = 0.9;
    pickupIn = 0.7;
    dogIn = 6;
    shieldIn = 14;
    chiliIn = 10;
    spawnCount = 0;
  }

  /**
   * Advance the world one fixed step. `move` is -1, 0 or 1 (unused: Pip always
   * runs forward), `jump`, `slideHeld` and `dash` are this step's inputs.
   * `attract` runs the title-screen idle: the world scrolls slowly and no
   * hazard can end the run. Returns an EVENT_* bitmask.
   */
  function step(dt, input, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    const p = state.player;

    if (attract) {
      // Title idle: a slow scroll, Pip jogging in place, hazards drift by harmlessly.
      const idleSpeed = 90;
      p.runPhase += dt * 10;
      for (const o of obstacles) {
        if (!o.active) continue;
        o.x -= idleSpeed * dt;
        if (o.x + o.w < -80) o.active = false;
      }
      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawnObstacle();
        spawnIn = random.range(1.4, 2.2);
      }
      return events;
    }

    if (state.over) return EVENT_OVER;

    // --- Vertical motion ---
    if (input.jump && p.onGround && !p.sliding) {
      p.vy = -TURKEY.jumpVelocity;
      p.onGround = false;
      p.sliding = false;
    }
    if (!p.onGround) {
      p.vy += TURKEY.gravity * dt;
      p.y += p.vy * dt;
      if (p.y >= FIELD.groundY - TURKEY.height) {
        p.y = FIELD.groundY - TURKEY.height;
        p.vy = 0;
        p.onGround = true;
      }
    }

    // --- Slide ---
    if (input.slide && p.onGround && !p.sliding) {
      p.sliding = true;
      p.slideLeft = TURKEY.slideTime;
    }
    if (p.sliding) {
      p.slideLeft -= dt;
      if (p.slideLeft <= 0 || !p.onGround) p.sliding = false;
    }

    // --- Dash ---
    if (input.dash && state.dashMeter > 40 && p.dashLeft <= 0) {
      p.dashLeft = DASH.seconds;
    }
    state.dashing = p.dashLeft > 0;
    if (state.dashing) {
      p.dashLeft -= dt;
      state.dashMeter = Math.max(0, state.dashMeter - DASH.drain * dt);
    } else {
      state.dashMeter = Math.min(100, state.dashMeter + DASH.regen * dt);
    }

    // --- Speed, distance, score ---
    const stage = stageOf(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      state.stageFlash = 2.2;
      state.score += 100;
      events |= EVENT_STAGE;
    }
    if (state.stageFlash > 0) state.stageFlash -= dt;
    // v2: the final sprint — the last 150 m, faster, and the farmer closes in.
    if (!state.sprintShown && state.distance >= FINAL_SPRINT_AT) {
      state.sprintShown = true;
      state.sprintFlash = 2.2;
      popup(TURKEY.x + 30, FIELD.groundY - 260, 'FINAL SPRINT!', '#f2c94c');
    }
    if (state.sprintFlash > 0) state.sprintFlash -= dt;
    if (state.dogFlash > 0) state.dogFlash -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.chiliLeft > 0) state.chiliLeft -= dt;
    // v2: the combo cools off — 4 s without corn and the multiplier drops.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    for (const pp of popups) {
      if (!pp.active) continue;
      pp.t += dt;
      pp.y -= 34 * dt;
      if (pp.t >= pp.ttl) pp.active = false;
    }
    let speed = speedFor(state.stage);
    if (p.mudLeft > 0) {
      p.mudLeft -= dt;
      speed *= 0.55;
    }
    if (state.dashing) speed *= DASH.boost;
    if (state.chiliLeft > 0) speed *= 1.35;
    if (state.distance >= FINAL_SPRINT_AT) speed *= FINAL_SPRINT_BOOST;
    state.speed = speed;
    const metres = (speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.score += metres;
    p.runPhase += dt * (speed / 40);

    // The farmer gains when Pip stumbles, loses ground while Pip runs clean —
    // half as fast in the final sprint, when the escape is almost won.
    if (p.invulnerable <= 0 && p.mudLeft <= 0) {
      const recovery = state.distance >= FINAL_SPRINT_AT
        ? FARMER.cleanRecovery * 0.5
        : FARMER.cleanRecovery;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + recovery * dt);
    }
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // --- Spawning ---
    spawnIn -= dt;
    if (spawnIn <= 0) {
      spawnObstacle();
      spawnIn = spawnIntervalFor(state.stage) * random.range(0.85, 1.25);
    }
    pickupIn -= dt;
    if (pickupIn <= 0) {
      spawnPickup();
      pickupIn = random.range(1.1, 2.1);
    }
    // v2: Rex, from 380 m on; the feather and the chilli, on their own clocks.
    dogIn -= dt;
    if (dogIn <= 0 && state.distance >= DOG.firstAt) {
      if (spawnDog()) events |= EVENT_DOG;
      dogIn = random.range(DOG.intervalMin, DOG.intervalMax);
    }
    shieldIn -= dt;
    if (shieldIn <= 0) {
      spawnPowerup(PTYPE_SHIELD);
      shieldIn = random.range(POWERUP.shieldEveryMin, POWERUP.shieldEveryMax);
    }
    chiliIn -= dt;
    if (chiliIn <= 0) {
      spawnPowerup(PTYPE_CHILI);
      chiliIn = random.range(POWERUP.chiliEveryMin, POWERUP.chiliEveryMax);
    }

    // --- Move the world left, test collisions ---
    const box = playerBox();
    for (const o of obstacles) {
      if (!o.active) continue;
      // Rex runs at the scroll speed plus his chase speed: he gains on Pip.
      o.x -= (speed + (o.chase || 0)) * dt;
      if (o.kind === KIND_KNIFE) o.spin += dt * 9;
      if (o.x + o.w < -80) {
        o.active = false;
        continue;
      }
      if (!o.passed && o.x + o.w < p.x) {
        o.passed = true;
        state.score += 2;
      }
      if (p.invulnerable > 0) continue;
      if (o.kind === KIND_MUD) {
        if (overlaps(box, o)) {
          p.mudLeft = 0.8;
          state.farmerGap = Math.max(0, state.farmerGap - FARMER.mudGain);
          o.active = false;
          if (state.farmerGap <= 0) {
            state.over = true;
            state.escaped = false;
            state.caughtReason = 'You bogged down in the mud — Farmer Bram caught up.';
            return events | EVENT_OVER;
          }
        }
        continue;
      }
      if (overlaps(box, o)) {
        events = stumble(events);
        o.active = false;
        if (events & EVENT_OVER) return events;
      }
    }

    for (const pk of pickups) {
      if (!pk.active) continue;
      pk.x -= speed * dt;
      if (pk.x < -60) {
        pk.active = false;
        continue;
      }
      const pickupBox = { x: pk.x - 16, y: pk.y - 16, w: 32, h: 32 };
      if (overlaps(box, pickupBox)) {
        pk.active = false;
        pk.taken = true;
        if (pk.ptype === PTYPE_SHIELD) {
          state.shield = true;
          popup(pk.x, pk.y - 30, 'FEATHER SHIELD!', '#9ed06a');
          events |= EVENT_SHIELD;
        } else if (pk.ptype === PTYPE_CHILI) {
          state.chiliLeft = POWERUP.chiliSeconds;
          state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + POWERUP.chiliGap);
          popup(pk.x, pk.y - 30, 'CHILI BOOST!', '#ff9d5c');
          events |= EVENT_CHILI;
        } else {
          // v2: corn builds the combo — x2 at 5 in a row, x3 at 10, x4 at 15.
          state.combo += 1;
          state.comboTimer = COMBO.window;
          state.multiplier = Math.min(COMBO.maxMult, 1 + Math.floor(state.combo / COMBO.step));
          const points = (pk.golden ? CORN.goldenPoints : CORN.points) * state.multiplier;
          state.score += points;
          state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + 6);
          popup(pk.x, pk.y - 30, `+${points}`, pk.golden ? '#ffd94d' : '#fff6e0');
          if (state.combo > 0 && state.combo % COMBO.step === 0 && state.multiplier > 1) {
            popup(TURKEY.x + 30, FIELD.groundY - 240, `COMBO x${state.multiplier}!`, '#f2c94c');
          }
          events |= EVENT_PICKUP;
        }
      }
    }

    // --- Caught or free ---
    if (state.farmerGap <= 0 && !state.over) {
      state.over = true;
      state.escaped = false;
      state.caughtReason = 'Farmer Bram caught up with you.';
      return events | EVENT_OVER;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = true;
      state.escaped = true;
      state.score += 500;
      events |= EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  return {
    state,
    variant,
    reset,
    step,
    stageOf,
    spawnCount: () => spawnCount,
  };
}
