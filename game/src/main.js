// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over. Three escape routes share the engine: keys 1/2/3 (or
// ?variant=a|b|c) switch the theme, hazards and speed on the title screen.
//
// ?seed=N fixes the hazard pattern. ?shot=start|play|end (with &seed=N and
// &variant=x) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot. ?selftest=1 runs the good
// autopilot headlessly to the escape and reports it in window.__selftest.
import { BEST_KEY, DEFAULT_VARIANT, STEP, VARIANTS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_CHILI, EVENT_DOG, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_SHIELD, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_PAUSE, ACTION_SLIDE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { selftest, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftestParam = params.get('selftest');
const variantParam = params.get('variant');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const startVariant = VARIANTS[variantParam] ? variantParam : DEFAULT_VARIANT;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Build a fresh world for a variant, keeping the same seed so runs compare fairly. */
function buildWorld(variantId) {
  return createWorld(createRandom(seed), variantId);
}

let world = buildWorld(startVariant);
let variant = VARIANTS[startVariant];

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, variant, scene.best, world.state.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runSelftest() {
  const result = selftest(world);
  window.__selftest = result;
  document.title = `selftest escaped=${result.escaped} distance=${result.distance} score=${result.score} lives=${result.lives} hits=${result.hits} pickups=${result.pickups} seconds=${result.seconds}`;
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Debug handle for playtests: the screen, the world and the variant, live.
  window.__turkey = {
    get screen() { return screen; },
    get world() { return world; },
    get variant() { return variant.id; },
    get best() { return best; },
  };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMusic();
    audio.gobble();
    announce(`Playing ${variant.title}. ${world.state.lives} lives. Run ${1500} metres to the woods.`);
  }

  function endGame(escaped) {
    screen = SCREEN_OVER;
    audio.stopMusic();
    if (escaped) audio.fanfare();
    else audio.caught();
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    announce(escaped
      ? `Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`
      : `Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  function switchVariant(id) {
    if (!VARIANTS[id] || id === variant.id) return;
    variant = VARIANTS[id];
    world = buildWorld(id);
    announce(`${variant.title}. Press Space or click to run.`);
  }

  function handleActions(actions) {
    const variantKey = input.takeVariantKey();
    if (variantKey && screen === SCREEN_TITLE) {
      switchVariant({ 1: 'a', 2: 'b', 3: 'c' }[variantKey]);
    }
    if (input.takeMuteKey()) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, slide: false, dash: false }, true);
      return;
    }
    // v2: the jump/slide/dash sounds existed in v1 but were never wired up.
    const wasGrounded = world.state.player.onGround;
    const wasSliding = world.state.player.sliding;
    const events = world.step(STEP, {
      jump: Boolean(actions & ACTION_JUMP),
      slide: input.sliding(),
      dash: Boolean(actions & ACTION_DASH),
    }, false);
    if (actions & ACTION_JUMP && wasGrounded && !world.state.player.onGround) audio.jump();
    if (input.sliding() && !wasSliding) audio.slide();
    if (actions & ACTION_DASH) audio.dash();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_BLOCK) {
      audio.shield();
      announce('The feather shield saved you! One hit blocked.');
    }
    if (events & EVENT_PICKUP) audio.coin(false);
    if (events & EVENT_SHIELD) {
      audio.shield();
      announce('Feather shield! It blocks one hit.');
    }
    if (events & EVENT_CHILI) {
      audio.chili();
      announce('Chili boost! Three seconds of fire.');
    }
    if (events & EVENT_DOG) {
      audio.bark();
      announce('Rex the farm dog is loose! Jump him!');
    }
    if (events & EVENT_STAGE) {
      audio.fanfare();
      announce(`${variant.stages[world.state.stage]}. The farmer is still behind you.`);
    }
    if (events & EVENT_OVER) endGame(Boolean(events & EVENT_ESCAPED));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Read the edge-triggered actions once per frame and hand them to both
    // the screen handler and the world step, so a jump is never eaten twice.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, variant, best, world.state.time);
  }

  // Leaving the tab pauses a running game rather than letting hazards pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });

  announce(`${variant.title}. Press Space or click to start.`);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (selftestParam) runSelftest();
else runGame();
