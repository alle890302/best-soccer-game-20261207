// passing.js — passing: the pass that travels, the through-ball, the one-two.
// One job: pick a target, send the ball, and pay out momentum when it arrives.

import { kickBall } from './ball.js';
import { recoverOnPass } from './stamina.js';

// Best teammate in the direction (dx, dy): most aligned, not the closest.
export function findPassTarget(players, carrier, dx, dy) {
  let best = null, bestScore = -1;
  for (const p of players) {
    if (p.team !== carrier.team || p === carrier) continue;
    const px = p.x - carrier.x, py = p.y - carrier.y;
    const d = Math.hypot(px, py) || 1;
    const align = (px * dx + py * dy) / d;        // 1 = straight ahead
    const score = align * 2 - d / 900;            // prefer ahead, penalise distance
    if (align > 0.15 && score > bestScore) { best = p; bestScore = score; }
  }
  if (best) return best;
  // No one ahead: fall back to the nearest teammate anywhere.
  let near = null, nd = 1e9;
  for (const p of players) {
    if (p.team !== carrier.team || p === carrier) continue;
    const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    if (d < nd) { near = p; nd = d; }
  }
  return near;
}

export function startPass(S, target, through) {
  const carrier = S.ball.owner;
  if (!carrier || !target) return false;
  // A through-ball is aimed into the space ahead of the runner, not at his feet.
  const team = S.teams[carrier.team];
  const lead = through ? 70 : 26;
  const tx = target.x + team.attack * lead + target.vx * 0.18;
  const ty = target.y + target.vy * 0.18;
  kickBall(S.ball, tx, ty, 460, 0);
  // Grace window: remember where the pass left the foot. The interception check
  // must not fire while the ball is still at the carrier's feet, where the two
  // pressers glue to him — a pass has to be allowed to leave the foot first.
  S.passFlight = { target, through: !!through, from: carrier, t: 0, x0: S.ball.x, y0: S.ball.y };
  S.stats.passesAtt++;
  return true;
}

// Called every frame while a pass is in the air.
export function updatePass(S, dt) {
  const f = S.passFlight;
  if (!f) return;
  f.t += dt;
  const b = S.ball;
  const dTarget = Math.hypot(b.x - f.target.x, b.y - f.target.y);
  const speed = Math.hypot(b.vx, b.vy);
  // Interception: an opponent standing on the ball's path steals it — but only
  // MID-FLIGHT. Until the ball has travelled ~45px from the passer's foot
  // (f.t > 0.12s), no interception: the pressers glued to the carrier would
  // otherwise steal the pass at the source on its first frame, before it can
  // leave the foot. A pass INTO traffic is still interceptable once it is out.
  const travelled = Math.hypot(b.x - f.x0, b.y - f.y0);
  if (f.t > 0.12 && travelled > 45) {
    for (const p of S.players) {
      if (p.team === f.from.team) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) < 16 && speed > 60) {
        S.passFlight = null;
        S.stats.passesLost = (S.stats.passesLost || 0) + 1;
        takePossession(S, p, true);
        S.momentum = Math.max(0, S.momentum - 25);
        S.banner = { text: 'INTERCEPTED!', sub: 'Momentum -25', until: S.time + 1.2 };
        return;
      }
    }
  }
  if (dTarget < 22 || speed < 40 || f.t > 1.4) {
    S.passFlight = null;
    S.stats.passesCmp++;
    S.momentum = Math.min(100, S.momentum + 12);
    if (S.momentum >= 100 && !S.peakCounted) { S.stats.momentumPeaks++; S.peakCounted = true; }
    if (S.momentum < 100) S.peakCounted = false;
    recoverOnPass(f.from);
    takePossession(S, f.target, false);
  }
}

export function takePossession(S, player, turnover) {
  if (S.ball.owner) S.ball.owner.hasBall = false;
  S.ball.owner = player;
  S.ball.free = false;
  player.hasBall = true;
  S.possession = player.team;
  if (player.team === 'home') S.controlled = player;
  if (turnover) S.banner = S.banner && S.time < S.banner.until ? S.banner : null;
}
