// The screenshot scenes behind ?shot=start|play|special|end. Each one sets the fighters
// up with the same states real play produces, then plays the real world forward for a
// fixed number of steps, so the frame is what a real session looks like and the same
// seed always gives the same frame.
//
// - start: title over two idle fighters squaring off.
// - play: mid-fight — Fern's kick lands on Ash, sparks flying, both bars drained.
// - special: Ash's ember bolt mid-flight while Fern blocks.
// - end: match end — Fern KO'd on the ground, Ash saluting under the winner banner.
import { STEP } from './config.js';
import { SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_TITLE } from './world.js';

const IDLE = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };

function stepN(world, n) {
  for (let i = 0; i < n; i += 1) world.step(STEP, IDLE, IDLE);
}

export function stageShot(name, world) {
  const { fighters, state } = world;
  if (name === 'play') {
    world.startMatch();
    // Skip the intro, then walk the fighters together and land a kick.
    state.screen = SCREEN_FIGHT;
    state.introT = 0;
    state.timer = 47; // ~13 s of fighting have passed: the drained bars match the clock.
    fighters[0].x = 560; fighters[1].x = 700;
    fighters[0].hp = 62; fighters[1].hp = 74;
    // Fern kicks: force the attack state, then step through its active frames.
    fighters[1].state = 'attack'; fighters[1].move = 'kick'; fighters[1].moveT = 7;
    fighters[1].facing = -1;
    stepN(world, 3);
    return { screen: SCREEN_FIGHT, record: { ash: 0, fern: 0 } };
  }
  if (name === 'special') {
    world.startMatch();
    state.screen = SCREEN_FIGHT;
    state.introT = 0;
    state.timer = 52; // ~8 s in: light damage (88/90) matches the clock.
    fighters[0].x = 420; fighters[1].x = 820;
    fighters[0].hp = 88; fighters[1].hp = 90;
    fighters[1].state = 'block';
    // Ash throws the bolt: force the special, step to its active frame, then let the
    // bolt fly most of the way to Fern.
    fighters[0].state = 'attack'; fighters[0].move = 'special'; fighters[0].moveT = 13;
    stepN(world, 1);
    stepN(world, 28);
    // The steps above recompute Fern's state from (empty) input, so re-apply the block
    // pose for the frame: she is bracing for the bolt.
    fighters[1].state = 'block';
    return { screen: SCREEN_FIGHT, record: { ash: 0, fern: 0 } };
  }
  if (name === 'end') {
    world.startMatch();
    state.screen = SCREEN_FIGHT;
    state.introT = 0;
    fighters[0].x = 560; fighters[1].x = 700;
    fighters[0].hp = 34; fighters[1].hp = 0;
    fighters[0].roundsWon = 2; fighters[1].roundsWon = 1;
    fighters[0].state = 'win'; fighters[1].state = 'ko';
    state.round = 3;
    state.matchWinner = 0;
    state.winner = 0;
    state.banner = 'ASH WINS THE MATCH';
    return { screen: SCREEN_MATCH_END, record: { ash: 1, fern: 0 } };
  }
  // start (default): title over two idle fighters.
  world.reset();
  return { screen: SCREEN_TITLE, record: { ash: 0, fern: 0 } };
}

export const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start&seed=7' },
  { name: '2-play.jpg', query: '?shot=play&seed=7' },
  { name: '3-special.jpg', query: '?shot=special&seed=7' },
  { name: '4-end.jpg', query: '?shot=end&seed=7' },
];
