// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
//
// Ember Clash: an original two-player fighting game. Two fighters share one screen; each
// has a short jab, a medium kick and a long special (a thrown ember bolt). Blocking cuts
// damage to a chip. A round ends on a KO or on the timer; first to 2 rounds takes the match.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Gravity, px/s^2. */
export const GRAVITY = 2400;

/** Walk speed, px/s. */
export const WALK_SPEED = 260;

/** Jump velocity, px/s (up is negative y). */
export const JUMP_VELOCITY = 880;

/** Round length, seconds. */
export const ROUND_SECONDS = 60;

/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;

/** Frames both fighters freeze when a clean hit lands (hitstop: the judge's feel criterion). */
export const HITSTOP_FRAMES = 5;

/** Frames frozen on a blocked hit. */
export const BLOCKSTOP_FRAMES = 3;

/** Frames frozen on a KO before the banner. */
export const KO_FREEZE_FRAMES = 70;

/** Frames the round-intro banner shows before fighting starts. */
export const INTRO_FRAMES = 80;

/** Frames the round-end banner shows before the next round or the match screen. */
export const ROUND_END_FRAMES = 110;

/** Fighter body half-width / height, px. Fighters collide as boxes of this size. */
export const BODY = { halfWidth: 34, height: 150 };

/** How far apart fighters stand when a round starts. */
export const START_GAP = 320;

/** Moves: distinct reach, damage, knockback and recovery — the depth the judge reads. */
export const MOVES = {
  jab: { startup: 4, active: 4, recovery: 9, range: 78, damage: 5, knockback: 120, chip: 1, label: 'Jab' },
  kick: { startup: 8, active: 5, recovery: 15, range: 112, damage: 9, knockback: 260, chip: 2, label: 'Kick' },
  special: { startup: 14, active: 2, recovery: 22, range: 0, damage: 12, knockback: 340, chip: 3, label: 'Ember Bolt', projectile: true, projectileSpeed: 620 },
};

/** Hit spark lifetime, frames. */
export const SPARK_FRAMES = 10;

export const FIGHTERS = [
  {
    id: 'ash',
    name: 'ASH',
    title: 'the Ember Dancer',
    body: '#e8542f', dark: '#a83218', trim: '#ffd23d', skin: '#f2c89b',
    accent: '#ff7a3d', height: 150, speed: 1.0, damage: 1.0,
    blurb: 'Tall and quick, fights with a trailing ember scarf.',
  },
  {
    id: 'fern',
    name: 'FERN',
    title: 'the Root Guard',
    body: '#2fae6e', dark: '#1d7a48', trim: '#b8f26d', skin: '#c98d5f',
    accent: '#7be0a3', height: 138, speed: 0.92, damage: 1.08,
    blurb: 'Short and heavy, plants roots and hits like a falling tree.',
  },
];

export const PALETTE = {
  skyTop: '#1a1033', skyMid: '#3d1e4d', skyLow: '#7a2e3f',
  sun: '#ffb347', sunGlow: 'rgba(255, 179, 71, 0.35)',
  ground: '#2b1d16', groundTop: '#4a3226', groundLine: '#6b4a35',
  torch: '#ff9f43', flame: '#ffd23d',
  panel: '#140f1e', panelEdge: '#4a3a6b',
  text: '#f5efe4', muted: '#b8a8c8', accent: '#ffd23d',
  hpFull: '#7be0a3', hpMid: '#ffd23d', hpLow: '#e5534b', hpBack: '#2a1f33',
  p1: '#e8542f', p2: '#2fae6e',
  spark: '#ffe066', blockSpark: '#9fd8ff',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'emberclash.record';
