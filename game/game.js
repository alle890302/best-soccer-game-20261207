// game.js — THE LAST TEN: the final 10 minutes of a cup final, 1–1, under floodlights.
// One job: the match itself — state machine, AI, tackles, goals, the clock, the ledger.
// Twist: stamina is the scoreboard. Sprint to press, pass to recover, every pass builds
// MOMENTUM 0–100 — and a shot at 100% momentum is unsaveable.

import { PITCH } from './pitch.js';
import { TEAMS, makeTeams, kickoffSpots } from './teams.js';
import { makeBall, updateBall } from './ball.js';
import { STAMINA, updateStamina, staminaFactor, teamStamina } from './stamina.js';
import { findPassTarget, startPass, updatePass, takePossession } from './passing.js';
import { doShoot, keeperSave } from './shooting.js';
import { makeCrowd, erupt, updateCrowd } from './crowd.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';

export const MATCH_SECONDS = 90;            // real seconds for the 10:00 in-game clock
export const CLOCK_RATE = 600 / MATCH_SECONDS;

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const S = {
    teams: TEAMS,
    mode: 'title',
    time: 0,
    clock: 600,
    score: { home: 1, away: 1 },
    momentum: 0,
    peakCounted: false,
    possession: 'home',
    controlled: null,
    passFlight: null,
    shot: null,
    banner: null,
    goalText: '',
    goalTimer: 0,
    paused: false,
    frozen: false,
    players: makeTeams(PITCH),
    ball: makeBall(PITCH),
    crowd: makeCrowd(),
    stats: freshStats(),
    audio: null,
  };
  S.controlled = S.players[4];              // a midfielder starts under your control
  S.ball.owner = S.controlled;
  S.ball.free = false;
  S.controlled.hasBall = true;
  const input = makeInput(canvas);
  input.attach();

  // Tiny WebAudio: whistle + goal cheer, generated, no files.
  function beep(freq, dur, type, when) {
    try {
      S.audio = S.audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = S.audio.createOscillator(), g = S.audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, S.audio.currentTime + (when || 0));
      g.gain.exponentialRampToValueAtTime(0.001, S.audio.currentTime + (when || 0) + dur);
      o.connect(g).connect(S.audio.destination);
      o.start(S.audio.currentTime + (when || 0));
      o.stop(S.audio.currentTime + (when || 0) + dur);
    } catch (e) { /* audio is garnish, never a blocker */ }
  }
  function whistle() { beep(2200, 0.25, 'square'); beep(2200, 0.4, 'square', 0.3); }
  function goalCheer() { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.35, 'triangle', i * 0.09)); }

  function freshStart() {
    S.mode = 'playing';
    S.clock = 600;
    S.score = { home: 1, away: 1 };
    S.momentum = 0;
    S.stats = freshStats();
    S.banner = { text: 'PASS TO CHARGE — SHOOT AT 100% MOMENTUM', sub: 'Sprint to press. Pass to recover. Every pass builds momentum.', until: S.time + 9 };
    kickoffSpots(S.players, PITCH, 'away');
    const mid = S.players[4];
    S.ball = makeBall(PITCH);
    S.ball.owner = mid; S.ball.free = false; mid.hasBall = true;
    S.controlled = mid;
    S.possession = 'home';
    S.passFlight = null; S.shot = null;
    whistle();
  }

  function onGoal(scoringTeam) {
    S.score[scoringTeam]++;
    S.mode = 'goal';
    S.goalTimer = 2.8;
    S.shot = null;
    S.passFlight = null;
    erupt(S.crowd);
    goalCheer();
    const mins = 80 + Math.round((600 - S.clock) / 60);
    S.goalText = scoringTeam === 'home'
      ? `HARBOUR LEAD ${S.score.home}–${S.score.away} · ${mins}TH MINUTE`
      : `CROWN EQUALISE… NO — CROWN LEAD ${S.score.away}–${S.score.home} · ${mins}TH MINUTE`;
    S.banner = null;
  }

  function movePlayer(p, tx, ty, dt, sprint) {
    const dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
    const max = (sprint ? 235 : 165) * staminaFactor(p);
    const ax = (dx / d) * max * 6 * dt;
    p.vx += ax; p.vy += (dy / d) * max * 6 * dt;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > max) { p.vx = (p.vx / sp) * max; p.vy = (p.vy / sp) * max; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.dist += sp * dt;
    if (p.team === 'home') S.stats.distance += (sp * dt) / 12;
    if (sprint && sp > 120) S.stats.sprintDist += (sp * dt) / 12;
    // Keep players on the grass (keepers stay near their line).
    p.x = Math.max(PITCH.x + p.r, Math.min(PITCH.x + PITCH.w - p.r, p.x));
    p.y = Math.max(PITCH.y + p.r, Math.min(PITCH.y + PITCH.h - p.r, p.y));
  }

  function aiTarget(p) {
    const b = S.ball;
    const team = TEAMS[p.team];
    const hasIt = S.possession === p.team;
    const shiftX = (b.x - PITCH.cx) * 0.22;
    const shiftY = (b.y - PITCH.cy) * 0.22;
    if (p.role === 'keeper') {
      const gx = p.team === 'home' ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
      return { x: gx, y: Math.max(PITCH.cy - 70, Math.min(PITCH.cy + 70, b.y * 0.55 + PITCH.cy * 0.45)) };
    }
    if (p.hasBall) {
      // Dribble at the goal you attack; shoot when close.
      const goalX = team.attack === 1 ? PITCH.rightGoalX : PITCH.leftGoalX;
      return { x: goalX, y: PITCH.cy + (p.y - PITCH.cy) * 0.3 };
    }
    if (S.ball.free && !S.passFlight) {
      // Loose ball: the nearest player of each side chases it.
      const mates = S.players.filter((q) => q.team === p.team && q.role !== 'keeper');
      const nearest = mates.reduce((a, q) => (Math.hypot(q.x - b.x, q.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? q : a), mates[0]);
      if (nearest === p) return { x: b.x, y: b.y };
    }
    if (hasIt) {
      // In possession: spread out, the forward pushes up for the through-ball.
      const push = p.role === 'forward' ? 90 * team.attack : 30 * team.attack;
      return { x: Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, p.hx + shiftX + push)), y: p.hy + shiftY };
    }
    // Defending: the two nearest outfielders press the carrier, the rest go goal-side.
    const carrier = S.ball.owner;
    const pressers = S.players
      .filter((q) => q.team === p.team && q.role !== 'keeper')
      .sort((a, q) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))
      .slice(0, 2);
    if (carrier && pressers.includes(p)) return { x: carrier.x, y: carrier.y };
    return { x: Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, p.hx + shiftX * 1.4)), y: p.hy + shiftY };
  }

  function updatePlaying(dt) {
    S.clock -= CLOCK_RATE * dt;
    if (S.clock <= 0) { S.clock = 0; S.mode = 'fulltime'; whistle(); return; }
    S.momentum = Math.max(0, S.momentum - 1.5 * dt);   // momentum leaks if you stall

    const dir = input.moveDir();
    const sprint = input.sprinting();
    const ctrl = S.controlled;

    // --- Player actions (only when Harbour have the ball and you hold it) ---
    const carrier = S.ball.owner;
    if (carrier === ctrl && S.mode === 'playing') {
      if (input.consume(' ') || input.consume('x')) {
        const aim = dir || { x: TEAMS.home.attack, y: 0 };
        const target = findPassTarget(S.players, carrier, aim.x, aim.y);
        const through = dir && Math.abs(aim.x) > 0.5 && target && target.role === 'forward';
        if (target) startPass(S, target, through);
      }
      if (input.consume('c') || input.consume('enter') || input.consume('k')) {
        doShoot(S, dir ? dir.y < 0 : Math.random() < 0.5);
      }
      const click = input.takeClick();
      if (click) {
        const aim = { x: click.x - carrier.x, y: click.y - carrier.y };
        const d = Math.hypot(aim.x, aim.y) || 1;
        const target = findPassTarget(S.players, carrier, aim.x / d, aim.y / d);
        if (target) startPass(S, target, false);
      }
    } else {
      input.takeClick();
      // Drain stale edge presses so they don't fire on the next touch.
      input.consume(' '); input.consume('x'); input.consume('c'); input.consume('k');
    }

    // --- Move everyone ---
    for (const p of S.players) {
      const wasStam = p.stamina;
      if (p === ctrl && S.ball.owner === ctrl) {
        if (dir) {
          const max = (sprint ? 235 : 165) * staminaFactor(p);
          p.vx += dir.x * max * 6 * dt; p.vy += dir.y * max * 6 * dt;
          const sp = Math.hypot(p.vx, p.vy);
          if (sp > max) { p.vx = (p.vx / sp) * max; p.vy = (p.vy / sp) * max; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.dist += sp * dt;
          S.stats.distance += (sp * dt) / 12;
          if (sprint && sp > 120) S.stats.sprintDist += (sp * dt) / 12;
          p.x = Math.max(PITCH.x + p.r, Math.min(PITCH.x + PITCH.w - p.r, p.x));
          p.y = Math.max(PITCH.y + p.r, Math.min(PITCH.y + PITCH.h - p.r, p.y));
        } else { p.vx *= 0.82; p.vy *= 0.82; }
        updateStamina(p, dt, sprint, !!dir);
      } else {
        const t = aiTarget(p);
        const isPresser = S.ball.owner && p.team !== S.ball.owner.team && p.role !== 'keeper' &&
          Math.hypot(p.x - S.ball.owner.x, p.y - S.ball.owner.y) < 220;
        movePlayer(p, t.x, t.y, dt, isPresser);
        updateStamina(p, dt, isPresser, true);
      }
      if (p.team === 'home' && p.stamina < wasStam) S.stats.staminaUsed += wasStam - p.stamina;
    }

    // --- Away AI with the ball: dribble, pass, shoot ---
    if (carrier && carrier.team === 'away' && !S.passFlight) {
      const goalX = PITCH.leftGoalX;
      const distGoal = Math.hypot(carrier.x - goalX, carrier.y - PITCH.cy);
      if (distGoal < 270 && Math.random() < dt * 0.9) {
        doShoot(S, Math.random() < 0.5, 0);   // away shots use flat power, not your momentum
      } else if (Math.random() < dt * 0.25) {
        const target = findPassTarget(S.players, carrier, -1, (Math.random() - 0.5) * 0.6);
        if (target) startPass(S, target, false);
      }
    }

    // --- Ball, passes, keeper, steals ---
    const goal = updateBall(S.ball, dt, PITCH);
    if (goal === 'goal-right') { onGoal('home'); return; }
    if (goal === 'goal-left') { onGoal('away'); return; }
    updatePass(S, dt);
    if (S.shot) {
      const keeperTeam = S.shot.shooter.team === 'home' ? 'away' : 'home';
      const keeper = S.players.find((p) => p.team === keeperTeam && p.role === 'keeper');
      if (keeper) keeperSave(S, keeper, dt);
      if (S.ball.free && Math.hypot(S.ball.vx, S.ball.vy) < 30) S.shot = null;
    }
    // Loose ball pickup.
    if (S.ball.free && !S.passFlight && !S.shot) {
      for (const p of S.players) {
        if (Math.hypot(p.x - S.ball.x, p.y - S.ball.y) < p.r + 10) {
          takePossession(S, p, false);
          break;
        }
      }
    }
    // Pressing steals: an opponent glued to the carrier wins it back.
    if (carrier && !S.passFlight) {
      for (const p of S.players) {
        if (p.team === carrier.team) continue;
        if (Math.hypot(p.x - carrier.x, p.y - carrier.y) < 17) {
          p.pressTime += dt;
          if (p.pressTime > 0.55) {
            p.pressTime = 0;
            if (p.team === 'home') S.stats.tackles++;
            S.momentum = Math.max(0, S.momentum - 15);
            S.banner = { text: p.team === 'home' ? 'WON IT BACK!' : 'DISPOSSESSED!', sub: p.team === 'home' ? 'Press wins the ball — momentum +6' : 'Crown press you off it — momentum -15', until: S.time + 1.2 };
            if (p.team === 'home') S.momentum = Math.min(100, S.momentum + 6);
            takePossession(S, p, true);
            break;
          }
        } else {
          p.pressTime = 0;
        }
      }
    }
    updateCrowd(S.crowd, dt, S.ball.x);
  }

  function update(dt) {
    if (input.consume('p')) S.paused = !S.paused;
    if (S.paused) return;
    if (S.mode === 'title') {
      if (input.consume('enter') || input.consume(' ')) freshStart();
    } else if (S.mode === 'playing') {
      updatePlaying(dt);
    } else if (S.mode === 'goal') {
      S.goalTimer -= dt;
      updateCrowd(S.crowd, dt, S.ball.x);
      updateBall(S.ball, dt, PITCH);
      if (S.goalTimer <= 0) {
        const conceding = S.goalText.includes('HARBOUR') ? 'away' : 'home';
        kickoffSpots(S.players, PITCH, conceding);
        const restart = S.players.find((p) => p.team === conceding && p.num === 5);
        S.ball = makeBall(PITCH);
        S.ball.owner = restart; S.ball.free = false; restart.hasBall = true;
        S.controlled = restart.team === 'home' ? restart : S.players[4];
        S.possession = conceding;
        S.mode = 'playing';
      }
    } else if (S.mode === 'fulltime') {
      if (input.consume('r') || input.consume('enter')) freshStart();
    }
  }

  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    if (!S.frozen) { S.time += dt; update(dt); }
    render(ctx, S);
    requestAnimationFrame(frame);
  }

  // Screenshot staging (?shot=cover|buildup|goal|fulltime): real renders, scripted state.
  const shotName = new URLSearchParams(location.search).get('shot');
  if (shotName) {
    applyShot(S, shotName, { erupt, kickoffSpots });
    S.frozen = true;
    S.time = 12.0;
    render(ctx, S);
  }
  requestAnimationFrame(frame);

  // Exposed for playtesting and screenshot tooling — same state the game renders.
  window.TLT = { S, start: freshStart, shot: (n) => applyShot(S, n, { erupt, kickoffSpots }) };
  return { S, input };
}

export function freshStats() {
  return { passesAtt: 0, passesCmp: 0, passesLost: 0, shots: 0, shotsOn: 0, tackles: 0, saves: 0, momentumPeaks: 0, staminaUsed: 0, distance: 0, sprintDist: 0 };
}
