// The screenshot scenes behind ?shot=start|play|end|dog&variant=x&seed=N. Each one
// plays the real rules forward from a fresh world for a fixed number of steps,
// steered by an autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame. The play pilot looks ahead
// and keeps all its lives; the end pilot reacts late, so it is caught out once
// the hazards speed up, as a hurried player is.

import { DOG, FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER, KIND_DOG, KIND_KNIFE, KIND_MUD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;

/**
 * The window of a jump, in seconds after take-off, during which the turkey's
 * feet stay above `topY`: solving groundY - v*t + (g/2)*t^2 = topY.
 * Null when the jump never gets that high (then the hazard is unjumpable).
 */
function jumpWindow(topY) {
  const v = TURKEY.jumpVelocity;
  const g = TURKEY.gravity;
  const disc = v * v - 2 * g * (FIELD.groundY - topY);
  if (disc <= 0) return null;
  const sq = Math.sqrt(disc);
  return { t1: (v - sq) / g, t2: (v + sq) / g };
}

/**
 * The autopilot: look at the nearest hazard ahead. A flying knife means slide;
 * anything else means jump, timed so the whole pass under the hazard happens
 * while Pip's feet are above its top. `late` shrinks the reaction time: the
 * end-scene pilot reacts late and gets caught out, as a hurried player is.
 */
export function autopilot(state, late = 0) {
  const p = state.player;
  const speed = state.speed;
  let nearest = null;
  let nearestX = Infinity;
  for (const o of state.obstacles) {
    if (!o.active || o.kind === KIND_MUD) continue;
    if (o.x + o.w < p.x) continue;
    if (o.x < nearestX) {
      nearestX = o.x;
      nearest = o;
    }
  }
  const input = { jump: false, slide: false, dash: false };
  if (!nearest) return input;
  // v2: Rex closes at the scroll speed PLUS his chase speed — jump earlier.
  const closing = nearest.kind === KIND_DOG ? speed + DOG.chaseSpeed : speed;
  const gapPx = nearest.x - (p.x + TURKEY.width);
  const gapSeconds = gapPx / Math.max(1, closing);
  if (nearest.kind === KIND_KNIFE) {
    // Slide when the knife is a third of a second out: the slide outlasts its pass.
    if (gapSeconds <= 0.3 - late) input.slide = true;
    return input;
  }
  const window = jumpWindow(nearest.y);
  if (!window) return input;
  const passSeconds = (TURKEY.width + nearest.w) / Math.max(1, closing);
  // The pass must start after Pip's feet clear the top (t1) and end before
  // they drop back below it (t2): the lead lives in [t1, t2 - pass]. Centre
  // it there; a late pilot jumps past the early edge and clips the top.
  const lo = window.t1;
  const hi = window.t2 - passSeconds;
  const ideal = hi < lo ? lo : (lo + hi) / 2;
  const lead = Math.max(0.05, ideal - late);
  if (gapSeconds <= lead && p.onGround) input.jump = true;
  return input;
}

/**
 * Set `world` to the named scene (start, play, end or dog; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'dog') {
    // v2 cover: a staged showcase of the new stuff — Pip mid-jump over Rex,
    // a feather shield floating ahead, combo x3 on the meter. Steered to a
    // real mid-run state first, then the pieces are placed by hand so the
    // frame is the same on every seed.
    for (let i = 0; i < 26 / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state, 0), false);
      if (events & EVENT_OVER) break;
    }
    const s = world.state;
    s.distance = 520;
    s.stage = 1;
    s.stageFlash = 0;
    s.combo = 12;
    s.comboTimer = 4;
    s.multiplier = 3;
    s.shield = true;
    s.farmerGap = 140;
    const p = s.player;
    // Pip at the top of his jump, right over Rex's back.
    p.y = FIELD.groundY - TURKEY.height - 64;
    p.vy = -260;
    p.onGround = false;
    const dog = s.obstacles.find((o) => !o.active);
    if (dog) {
      dog.active = true;
      dog.kind = KIND_DOG;
      dog.w = DOG.width;
      dog.h = DOG.height;
      dog.x = 372;
      dog.y = FIELD.groundY - DOG.height;
      dog.passed = false;
      dog.spin = 0;
      dog.chase = DOG.chaseSpeed;
    }
    const feather = s.pickups.find((pk) => !pk.active);
    if (feather) {
      feather.active = true;
      feather.ptype = 'shield';
      feather.golden = false;
      feather.taken = false;
      feather.x = 780;
      feather.y = FIELD.groundY - 46;
    }
    return { screen: SCREEN_PLAY, best: Math.floor(s.score) };
  }
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { jump: false, slide: false, dash: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const late = name === 'end' ? 0.22 : 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, late), false);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}

/** Run the world headlessly with the good pilot: used by ?selftest=1. */
export function selftest(world) {
  world.reset();
  let steps = 0;
  let hits = 0;
  let pickups = 0;
  const maxSteps = 300 / STEP;
  for (; steps < maxSteps; steps += 1) {
    const events = world.step(STEP, autopilot(world.state, 0), false);
    if (events & 1) hits += 1;
    if (events & 16) pickups += 1;
    if (events & EVENT_OVER) break;
  }
  const s = world.state;
  return {
    escaped: s.escaped,
    over: s.over,
    distance: Math.floor(s.distance),
    score: Math.floor(s.score),
    lives: s.lives,
    hits,
    pickups,
    seconds: +(steps * STEP).toFixed(1),
    obstaclesSpawned: world.spawnCount(),
  };
}
