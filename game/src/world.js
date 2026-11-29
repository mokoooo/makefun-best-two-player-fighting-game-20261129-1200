// The fight itself: two fighters, fixed 1/60 s steps, no DOM. A fighter is a state machine
// (idle / walk / jump / attack / block / hit / ko / win); moves have startup, active and
// recovery frames, distinct ranges and damage; blocking chips damage; a round ends on a KO
// or on the timer, and first to 2 rounds takes the match.
//
// Screens: title -> intro -> fight -> roundEnd -> (intro | matchEnd). The main loop owns
// the title screen; this module owns everything from the round intro on.
import {
  BODY, FIELD, FIGHTERS, GRAVITY, HITSTOP_FRAMES, BLOCKSTOP_FRAMES, INTRO_FRAMES,
  JUMP_VELOCITY, KO_FREEZE_FRAMES, MOVES, ROUND_END_FRAMES, ROUND_SECONDS,
  ROUNDS_TO_WIN, SPARK_FRAMES, START_GAP, STEP, WALK_SPEED,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_INTRO = 'intro';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_JUMP = 8;
export const EVENT_SPECIAL = 16;
export const EVENT_ROUND = 32;

function makeFighter(def, x, facing) {
  return {
    def, x, y: FIELD.groundY, vx: 0, vy: 0, facing,
    hp: 100, roundsWon: 0,
    state: 'idle', stateT: 0, move: null, moveT: 0, hasHit: false,
    onGround: true, walkPhase: 0, flashT: 0,
  };
}

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    round: 1,
    timer: ROUND_SECONDS,
    introT: 0,
    roundEndT: 0,
    koT: 0,
    hitstop: 0,
    winner: null,
    matchWinner: null,
    banner: '',
    sparks: [],
    projectiles: [],
    koPending: false,
    seed: random,
  };
  const fighters = [
    makeFighter(FIGHTERS[0], FIELD.width / 2 - START_GAP / 2, 1),
    makeFighter(FIGHTERS[1], FIELD.width / 2 + START_GAP / 2, -1),
  ];

  function resetPositions() {
    fighters[0].x = FIELD.width / 2 - START_GAP / 2;
    fighters[1].x = FIELD.width / 2 + START_GAP / 2;
    for (const f of fighters) {
      f.y = FIELD.groundY; f.vx = 0; f.vy = 0;
      f.hp = 100; f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0;
      f.hasHit = false; f.onGround = true; f.flashT = 0;
    }
    fighters[0].facing = 1;
    fighters[1].facing = -1;
    state.projectiles = [];
    state.sparks = [];
    state.koPending = false;
  }

  function startRound() {
    resetPositions();
    state.timer = ROUND_SECONDS;
    state.screen = SCREEN_INTRO;
    state.introT = INTRO_FRAMES;
    state.banner = `ROUND ${state.round}`;
  }

  function startMatch() {
    state.round = 1;
    state.matchWinner = null;
    state.winner = null;
    for (const f of fighters) f.roundsWon = 0;
    startRound();
  }

  function endRound(winnerIdx) {
    state.winner = winnerIdx;
    state.screen = SCREEN_ROUND_END;
    state.roundEndT = ROUND_END_FRAMES;
    if (winnerIdx !== null) {
      fighters[winnerIdx].roundsWon += 1;
      fighters[winnerIdx].state = 'win';
      fighters[1 - winnerIdx].state = 'ko';
      state.banner = 'K.O.!';
      if (fighters[winnerIdx].roundsWon >= ROUNDS_TO_WIN) {
        state.matchWinner = winnerIdx;
        state.banner = `${fighters[winnerIdx].def.name} WINS THE MATCH`;
      }
    } else {
      state.banner = 'DRAW — ROUND AGAIN';
    }
  }

  function addSpark(x, y, blocked) {
    state.sparks.push({ x, y, t: SPARK_FRAMES, blocked });
  }

  function applyHit(attacker, defender, move) {
    const dmg = Math.round(move.damage * attacker.def.damage);
    const blocking = defender.state === 'block' && defender.facing === -attacker.facing;
    const hitX = defender.x - attacker.facing * BODY.halfWidth;
    const hitY = defender.y - BODY.height * 0.55;
    if (blocking) {
      defender.hp = Math.max(0, defender.hp - move.chip);
      defender.vx = attacker.facing * 40;
      addSpark(hitX, hitY, true);
      state.hitstop = BLOCKSTOP_FRAMES;
      return EVENT_BLOCK;
    }
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.vx = attacker.facing * move.knockback;
    defender.vy = -60;
    defender.onGround = false;
    defender.state = 'hit';
    defender.stateT = move.damage >= 9 ? 16 : 11;
    defender.move = null;
    defender.flashT = 6;
    addSpark(hitX, hitY, false);
    state.hitstop = HITSTOP_FRAMES;
    let ev = EVENT_HIT;
    if (defender.hp <= 0) {
      state.koPending = true;
      state.koT = KO_FREEZE_FRAMES;
      ev |= EVENT_KO;
    }
    return ev;
  }

  function tryAttackHit(attacker, defender) {
    const move = MOVES[attacker.move];
    if (!move || attacker.hasHit) return 0;
    if (move.projectile) {
      // The bolt leaves on the first active frame; its own collision handles the hit.
      state.projectiles.push({
        x: attacker.x + attacker.facing * (BODY.halfWidth + 10),
        y: attacker.y - BODY.height * 0.6,
        vx: attacker.facing * move.projectileSpeed,
        owner: attacker, damage: move.damage, alive: true,
      });
      attacker.hasHit = true;
      return EVENT_SPECIAL;
    }
    const reach = BODY.halfWidth + move.range;
    const dx = (defender.x - attacker.x) * attacker.facing;
    const overlap = dx > -BODY.halfWidth && dx < reach;
    const vertical = Math.abs(defender.y - attacker.y) < 130;
    if (!overlap || !vertical) return 0;
    attacker.hasHit = true;
    return applyHit(attacker, defender, move);
  }

  function startAttack(f, moveId) {
    f.state = 'attack';
    f.move = moveId;
    f.moveT = 0;
    f.hasHit = false;
    f.vx = 0;
  }

  function updateFighter(f, foe, input) {
    if (f.state === 'ko' || f.state === 'win') return;
    if (f.flashT > 0) f.flashT -= 1;
    if (f.state === 'hit') {
      // Knockback decays: a hit fighter slides, then stops, instead of gliding to the wall.
      f.vx *= 0.86;
      if (Math.abs(f.vx) < 5) f.vx = 0;
      f.stateT -= 1;
      if (f.stateT <= 0) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'attack') {
      const move = MOVES[f.move];
      f.moveT += 1;
      if (f.moveT >= move.startup && f.moveT < move.startup + move.active) {
        // Active frames: the hit check runs in step() so both fighters are read together.
      }
      if (f.moveT >= move.startup + move.active + move.recovery) {
        f.state = 'idle'; f.move = null; f.moveT = 0;
      }
    } else {
      // Idle / walk / jump / block: read the controls.
      const speed = WALK_SPEED * f.def.speed;
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (input.block && f.onGround) {
        f.state = 'block';
        f.vx = 0;
      } else if (dir !== 0) {
        // Air drift keeps the jump pose; grounded movement walks.
        if (f.onGround) {
          f.state = 'walk';
          f.walkPhase += Math.abs(dir) * 0.25;
          f.facing = dir;
        }
        f.vx = dir * speed;
      } else {
        f.state = f.onGround ? 'idle' : 'jump';
        f.vx = 0;
      }
      if (input.jump && f.onGround && f.state !== 'block') {
        f.vy = -JUMP_VELOCITY;
        f.onGround = false;
        f.state = 'jump';
        return EVENT_JUMP;
      }
      if (f.onGround && !input.block) {
        if (input.jab) startAttack(f, 'jab');
        else if (input.kick) startAttack(f, 'kick');
        else if (input.special) startAttack(f, 'special');
      }
    }
    // Face the foe whenever not mid-attack: a fighter never shows their back.
    if (f.state !== 'attack' && f.state !== 'hit') {
      f.facing = foe.x >= f.x ? 1 : -1;
    }
    return 0;
  }

  function integrate(f) {
    f.vy += GRAVITY * STEP;
    f.x += f.vx * STEP;
    f.y += f.vy * STEP;
    if (f.y >= FIELD.groundY) {
      f.y = FIELD.groundY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') f.state = 'idle';
    }
    f.x = Math.max(40, Math.min(FIELD.width - 40, f.x));
  }

  function separate() {
    const [a, b] = fighters;
    const minGap = BODY.halfWidth * 2 + 4;
    const dx = b.x - a.x;
    if (Math.abs(dx) < minGap && Math.abs(a.y - b.y) < BODY.height) {
      const push = (minGap - Math.abs(dx)) / 2 || 1;
      const dir = dx >= 0 ? 1 : -1;
      a.x = Math.max(40, a.x - dir * push);
      b.x = Math.min(FIELD.width - 40, b.x + dir * push);
    }
  }

  function step(dt, input1, input2) {
    let events = 0;
    if (state.hitstop > 0) {
      state.hitstop -= 1;
      return 0;
    }
    if (state.screen === SCREEN_INTRO) {
      state.introT -= 1;
      if (state.introT <= 0) {
        state.screen = SCREEN_FIGHT;
        state.banner = 'FIGHT!';
      }
      return 0;
    }
    if (state.screen === SCREEN_ROUND_END) {
      state.roundEndT -= 1;
      if (state.roundEndT <= 0) {
        if (state.matchWinner !== null) {
          state.screen = SCREEN_MATCH_END;
        } else {
          if (state.winner !== null) state.round += 1;
          startRound();
        }
      }
      return 0;
    }
    if (state.screen !== SCREEN_FIGHT) return 0;

    state.timer -= dt;
    events |= updateFighter(fighters[0], fighters[1], input1);
    events |= updateFighter(fighters[1], fighters[0], input2);
    // Active-frame hit checks, after both fighters moved this step.
    for (const [att, def] of [[fighters[0], fighters[1]], [fighters[1], fighters[0]]]) {
      if (att.state === 'attack' && att.move) {
        const move = MOVES[att.move];
        if (att.moveT >= move.startup && att.moveT < move.startup + move.active) {
          events |= tryAttackHit(att, def);
        }
      }
    }
    integrate(fighters[0]);
    integrate(fighters[1]);
    separate();

    // Projectiles fly and hit.
    for (const p of state.projectiles) {
      if (!p.alive) continue;
      p.x += p.vx * STEP;
      const foe = p.owner === fighters[0] ? fighters[1] : fighters[0];
      const hit = Math.abs(p.x - foe.x) < BODY.halfWidth + 12 &&
        Math.abs(p.y - (foe.y - BODY.height * 0.55)) < BODY.height * 0.6;
      if (hit) {
        p.alive = false;
        events |= applyHit(p.owner, foe, MOVES.special);
      } else if (p.x < -20 || p.x > FIELD.width + 20) {
        p.alive = false;
      }
    }
    state.projectiles = state.projectiles.filter((p) => p.alive);
    for (const s of state.sparks) s.t -= 1;
    state.sparks = state.sparks.filter((s) => s.t > 0);

    if (state.koPending) {
      state.koT -= 1;
      if (state.koT <= 0) {
        const loser = fighters[0].hp <= 0 ? 0 : 1;
        state.koPending = false;
        events |= EVENT_ROUND;
        endRound(1 - loser);
      }
      return events;
    }
    if (state.timer <= 0) {
      state.timer = 0;
      events |= EVENT_ROUND;
      const [a, b] = fighters;
      endRound(a.hp === b.hp ? null : (a.hp > b.hp ? 0 : 1));
    }
    return events;
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.round = 1;
    state.timer = ROUND_SECONDS;
    state.winner = null;
    state.matchWinner = null;
    state.banner = '';
    state.hitstop = 0;
    resetPositions();
  }

  return {
    state, fighters,
    step, startMatch, startRound, endRound, reset,
    fighterAt: (i) => fighters[i],
  };
}
