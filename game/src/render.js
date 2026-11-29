// The painter: a dusk arena, two fighters drawn from canvas shapes (no borrowed art),
// health bars, round pips, timer, banners and hit sparks. The playfield is a fixed
// 1280x720 logical area scaled to the window; nothing here reads the screen size.
import { BODY, FIELD, FONT, MOVES, PALETTE } from './config.js';
import {
  SCREEN_FIGHT, SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_ROUND_END, SCREEN_TITLE,
} from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let frame = 0;

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawStage(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun with a glow.
    ctx.fillStyle = PALETTE.sunGlow;
    ctx.beginPath(); ctx.arc(640, 300, 130, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(640, 300, 62, 0, Math.PI * 2); ctx.fill();
    // Far ridge, near ridge.
    ctx.fillStyle = '#241a33';
    ctx.beginPath(); ctx.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 160) ctx.lineTo(x, 430 + Math.sin(x * 0.004) * 40);
    ctx.lineTo(FIELD.width, FIELD.groundY); ctx.lineTo(0, FIELD.groundY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c1426';
    ctx.beginPath(); ctx.moveTo(0, 540);
    for (let x = 0; x <= FIELD.width; x += 120) ctx.lineTo(x, 520 + Math.sin(x * 0.007 + 2) * 26);
    ctx.lineTo(FIELD.width, FIELD.groundY); ctx.lineTo(0, FIELD.groundY); ctx.closePath(); ctx.fill();
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = PALETTE.groundLine;
    ctx.fillRect(0, FIELD.groundY + 10, FIELD.width, 3);
    // Torches at the arena edges, flames flickering.
    for (const tx of [70, FIELD.width - 70]) {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(tx - 4, FIELD.groundY - 90, 8, 90);
      const flick = Math.sin(time * 0.09 + tx) * 4;
      ctx.fillStyle = PALETTE.torch;
      ctx.beginPath();
      ctx.moveTo(tx - 12, FIELD.groundY - 88);
      ctx.quadraticCurveTo(tx + flick, FIELD.groundY - 140, tx + 12, FIELD.groundY - 88);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(tx - 6, FIELD.groundY - 90);
      ctx.quadraticCurveTo(tx + flick * 0.5, FIELD.groundY - 122, tx + 6, FIELD.groundY - 90);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawShadow(f) {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(f.x, FIELD.groundY + 14, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function limb(ctx2, x1, y1, x2, y2, w, color) {
    ctx2.strokeStyle = color;
    ctx2.lineWidth = w;
    ctx2.lineCap = 'round';
    ctx2.beginPath(); ctx2.moveTo(x1, y1); ctx2.lineTo(x2, y2); ctx2.stroke();
  }

  // Draw one fighter from canvas shapes. Local origin is the feet; +x is the facing
  // direction (the caller flips the context for a left-facing fighter).
  function drawFighter(f, time) {
    const def = f.def;
    const h = def.height;
    const bob = f.state === 'idle' ? Math.sin(time * 0.06 + f.x) * 2 : 0;
    const flash = f.flashT > 0;
    const body = flash ? '#ffffff' : def.body;
    const dark = flash ? '#dddddd' : def.dark;
    const skin = flash ? '#ffffff' : def.skin;

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    if (f.state === 'ko') {
      // Lying flat on the ground, head to the left of the body.
      ctx.fillStyle = body;
      roundRect(ctx, -70, -22, 110, 24, 10);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(-78, -10, 13, 0, Math.PI * 2); ctx.fill();
      if (def.id === 'ash') {
        ctx.fillStyle = def.trim;
        ctx.fillRect(-92, -16, 16, 5);
      } else {
        ctx.fillStyle = def.trim;
        ctx.beginPath(); ctx.moveTo(-78, -24); ctx.lineTo(-70, -34); ctx.lineTo(-64, -22); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      return;
    }

    const hipY = -h * 0.48 + bob * 0.3;
    const shoulderY = -h * 0.82 + bob;
    const headY = -h * 0.94 + bob;
    const stepSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    const airTuck = f.state === 'jump' ? 12 : 0;

    // Legs.
    limb(ctx, 0, hipY, -12 + stepSwing, -airTuck, 13, dark);
    limb(ctx, 0, hipY, 12 - stepSwing, -airTuck, 13, dark);
    // Torso (gi top, slightly wider at the shoulders).
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-20, hipY);
    ctx.lineTo(-24, shoulderY);
    ctx.lineTo(24, shoulderY);
    ctx.lineTo(20, hipY);
    ctx.closePath(); ctx.fill();
    // Belt.
    ctx.fillStyle = def.trim;
    ctx.fillRect(-21, hipY - 6, 42, 7);
    // Head.
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(2, headY, 15, 0, Math.PI * 2); ctx.fill();
    // Eyes: a single determined slit facing the foe.
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(8, headY - 3, 6, 3);

    if (def.id === 'ash') {
      // Headband with a trailing scarf that waves.
      ctx.fillStyle = def.trim;
      ctx.fillRect(-13, headY - 12, 30, 6);
      const wave = Math.sin(time * 0.12) * 6;
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(-12, headY - 9);
      ctx.lineTo(-44, headY - 16 + wave);
      ctx.lineTo(-40, headY - 2 + wave);
      ctx.lineTo(-12, headY - 4);
      ctx.closePath(); ctx.fill();
    } else {
      // Leaf crest on the head.
      ctx.fillStyle = def.trim;
      for (const [lx, ly, s] of [[-6, -14, 9], [2, -18, 11], [10, -13, 8]]) {
        ctx.beginPath();
        ctx.moveTo(2 + lx - s * 0.5, headY + ly);
        ctx.lineTo(2 + lx, headY + ly - s);
        ctx.lineTo(2 + lx + s * 0.5, headY + ly);
        ctx.closePath(); ctx.fill();
      }
    }

    // Arms, by pose.
    const armY = shoulderY + 8;
    if (f.state === 'attack' && f.move === 'jab') {
      // Front arm snapped straight out; back arm tucked.
      limb(ctx, 0, armY, 52, armY - 2, 11, skin);
      limb(ctx, 0, armY + 6, -10, armY + 16, 11, skin);
    } else if (f.state === 'attack' && f.move === 'kick') {
      // Front leg extended, body leaning back; arms out for balance.
      limb(ctx, 0, hipY, 58, hipY - 18, 13, dark);
      limb(ctx, 0, armY, -26, armY - 14, 11, skin);
      limb(ctx, 0, armY, 18, armY - 22, 11, skin);
    } else if (f.state === 'attack' && f.move === 'special') {
      // Both arms raised, palms together, charging the bolt.
      limb(ctx, 0, armY, 26, armY - 34, 11, skin);
      limb(ctx, 0, armY, 14, armY - 38, 11, skin);
      ctx.fillStyle = PALETTE.sun;
      ctx.beginPath(); ctx.arc(30, armY - 42, 8 + Math.sin(time * 0.2) * 2, 0, Math.PI * 2); ctx.fill();
    } else if (f.state === 'block') {
      // Both forearms vertical in front of the face.
      limb(ctx, 0, armY, 22, armY - 26, 12, skin);
      limb(ctx, 0, armY + 8, 26, armY - 18, 12, skin);
    } else if (f.state === 'win') {
      // Victor's salute: front arm up.
      limb(ctx, 0, armY, 26, armY - 40, 11, skin);
      limb(ctx, 0, armY + 6, -12, armY + 18, 11, skin);
    } else if (f.state === 'hit') {
      // Reeling back, arms flailing.
      limb(ctx, 0, armY, -24, armY - 26, 11, skin);
      limb(ctx, 0, armY + 6, -18, armY + 6, 11, skin);
    } else {
      // Guard: front fist up, back fist at the chest.
      const guardBob = Math.sin(time * 0.06 + f.x) * 2;
      limb(ctx, 0, armY, 20, armY - 16 + guardBob, 11, skin);
      limb(ctx, 0, armY + 6, 10, armY + 12, 11, skin);
    }
    ctx.restore();
  }

  function drawProjectiles(world) {
    for (const p of world.state.projectiles) {
      ctx.fillStyle = 'rgba(255, 122, 61, 0.4)';
      ctx.beginPath(); ctx.arc(p.x - p.vx * 0.03, p.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.sun;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawSparks(world) {
    for (const s of world.state.sparks) {
      const a = s.t / 10;
      ctx.strokeStyle = s.blocked ? PALETTE.blockSpark : PALETTE.spark;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      const r = 10 + (10 - s.t) * 2.4;
      for (let i = 0; i < 8; i += 1) {
        const ang = (i / 8) * Math.PI * 2 + s.t * 0.3;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(ang) * r * 0.4, s.y + Math.sin(ang) * r * 0.4);
        ctx.lineTo(s.x + Math.cos(ang) * r, s.y + Math.sin(ang) * r);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  function hpColor(hp) {
    return hp > 50 ? PALETTE.hpFull : hp > 25 ? PALETTE.hpMid : PALETTE.hpLow;
  }

  function drawHud(world) {
    const [a, b] = world.fighters;
    // Health bars.
    for (const [f, x, align] of [[a, 40, 1], [b, FIELD.width - 40, -1]]) {
      const w = 480;
      const bx = align === 1 ? x : x - w;
      ctx.fillStyle = PALETTE.hpBack;
      roundRect(ctx, bx - 3, 21, w + 6, 26, 6); ctx.fill();
      const frac = Math.max(0, f.hp / 100);
      const fillW = w * frac;
      ctx.fillStyle = hpColor(f.hp);
      if (align === 1) {
        roundRect(ctx, bx, 24, Math.max(4, fillW), 20, 4); ctx.fill();
      } else {
        roundRect(ctx, bx + w - Math.max(4, fillW), 24, Math.max(4, fillW), 20, 4); ctx.fill();
      }
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 22px ${FONT}`;
      ctx.textAlign = align === 1 ? 'left' : 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(f.def.name, align === 1 ? bx : bx + w, 72);
      ctx.font = `400 14px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(f.def.title, align === 1 ? bx : bx + w, 92);
      // Round pips.
      for (let i = 0; i < 2; i += 1) {
        const px = align === 1 ? bx + i * 26 : bx + w - 18 - i * 26;
        ctx.fillStyle = i < f.roundsWon ? PALETTE.accent : PALETTE.hpBack;
        ctx.beginPath(); ctx.arc(px + 9, 106, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    // Timer in the middle.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.arc(FIELD.width / 2, 44, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(world.state.timer)), FIELD.width / 2, 54);
    ctx.font = `400 12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`ROUND ${world.state.round}`, FIELD.width / 2, 96);
  }

  function drawBanner(text, sub, big) {
    ctx.fillStyle = 'rgba(10, 6, 18, 0.45)';
    ctx.fillRect(0, 250, FIELD.width, 150);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 ${big ? 84 : 64}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, FIELD.width / 2, 330);
    if (sub) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 22px ${FONT}`;
      ctx.fillText(sub, FIELD.width / 2, 372);
    }
  }

  function drawControlsHint() {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      'P1 ASH — A/D move · W jump · S block · F jab · G kick · H ember bolt        P2 FERN — ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; ember bolt',
      FIELD.width / 2, FIELD.height - 16,
    );
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 92px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('EMBER CLASH', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 26px ${FONT}`;
    ctx.fillText('Two fighters. One arena. First to two rounds.', FIELD.width / 2, 236);
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = PALETTE.p1;
    ctx.fillText('ASH — the Ember Dancer', FIELD.width / 2 - 260, 300);
    ctx.fillStyle = PALETTE.p2;
    ctx.fillText('FERN — the Root Guard', FIELD.width / 2 + 260, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText('Press Enter or click to fight', FIELD.width / 2, 420);
    drawControlsHint();
  }

  function draw(world, screen, record) {
    frame += 1;
    fit();
    const time = frame;
    drawStage(time);
    for (const f of world.fighters) drawShadow(f);
    for (const f of world.fighters) drawFighter(f, time);
    drawProjectiles(world);
    drawSparks(world);
    if (screen !== SCREEN_TITLE) drawHud(world);
    if (screen === SCREEN_TITLE) {
      drawTitle(world);
    } else if (screen === SCREEN_INTRO) {
      drawBanner(world.state.banner, 'First to two rounds takes the match', false);
      drawControlsHint();
    } else if (screen === SCREEN_FIGHT && world.state.banner === 'FIGHT!' && world.state.introT <= 0) {
      // The FIGHT! banner lingers for the first half-second of the round.
      if (world.state.timer > 59.4) drawBanner('FIGHT!', '', false);
      drawControlsHint();
    } else if (screen === SCREEN_ROUND_END) {
      const w = world.state.winner;
      const sub = world.state.matchWinner !== null
        ? `${world.fighters[world.state.matchWinner].def.name} takes the match`
        : `Round ${world.state.round} goes to ${w !== null ? world.fighters[w].def.name : 'no one'}`;
      drawBanner(world.state.banner, sub, world.state.matchWinner !== null);
    } else if (screen === SCREEN_MATCH_END) {
      const w = world.fighters[world.state.matchWinner];
      drawBanner(`${w.def.name} WINS`, `${w.def.title} — ${w.roundsWon} rounds to ${world.fighters[1 - world.state.matchWinner].roundsWon}. Press R to fight again.`, true);
    } else if (screen === SCREEN_FIGHT) {
      drawControlsHint();
    }
    if (record) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 13px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`Ash ${record.ash} — ${record.fern} Fern`, FIELD.width - 28, FIELD.height - 40);
    }
  }

  return { draw };
}
