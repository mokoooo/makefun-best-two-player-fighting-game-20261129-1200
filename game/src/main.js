// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, round intro, fight, round end and match end.
//
// ?seed=N fixes the random pattern. ?shot=start|play|special|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BLOCK, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_SPECIAL,
  SCREEN_FIGHT, SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_ROUND_END, SCREEN_TITLE,
  createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

// A read-only handle for automated checks (interaction tests drive the real UI and read
// state back through this; it changes nothing about how the game plays).
window.__fc = { world, audioState: () => sound.state() };

function readRecord() {
  try {
    return JSON.parse(window.localStorage.getItem(RECORD_KEY) ?? '{"ash":0,"fern":0}');
  } catch {
    return { ash: 0, fern: 0 };
  }
}

function saveRecord(value) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(value));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.record);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let record = readRecord();
  let paused = false;
  let accumulator = 0;
  let last = performance.now();

  // Sound unlocks on the first gesture (browsers block audio before one).
  canvas.addEventListener('pointerdown', () => { sound.unlock(); sound.click(); });
  window.addEventListener('keydown', (event) => {
    sound.unlock();
    if (event.code === 'Enter' || event.code === 'Space') {
      if (!event.repeat) sound.click();
    }
  });

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen === SCREEN_MATCH_END) {
      world.startMatch();
      screen = SCREEN_INTRO;
      record = readRecord();
      announce('Rematch. Round 1.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      world.startMatch();
      screen = SCREEN_INTRO;
      announce('Round 1. Fight!');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_FIGHT) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Fighting.');
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_MATCH_END) {
      world.startMatch();
      screen = SCREEN_INTRO;
      record = readRecord();
      announce('Rematch. Round 1.');
    }
    const pads = input.takePads();
    let events = 0;
    if (!paused) {
      while (accumulator >= STEP) {
        events |= world.step(STEP, pads[0], pads[1]);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // The world owns the screen from the intro on; the loop mirrors it back.
    if (screen !== SCREEN_TITLE) {
      screen = world.state.screen;
      if (screen === SCREEN_TITLE) screen = SCREEN_TITLE;
    }
    if (events & EVENT_HIT) sound.hit();
    if (events & EVENT_BLOCK) sound.block();
    if (events & EVENT_KO) sound.ko();
    if (events & EVENT_SPECIAL) sound.whoosh();
    if (events & EVENT_JUMP) sound.jump();
    if (world.state.matchWinner !== null && screen === SCREEN_MATCH_END && record) {
      const w = world.fighters[world.state.matchWinner].def.id;
      record[w] += 1;
      saveRecord(record);
      // Count each match once.
      record = null;
    }
    renderer.draw(world, screen, readRecord());
  }

  // Leaving the tab pauses a running fight rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
