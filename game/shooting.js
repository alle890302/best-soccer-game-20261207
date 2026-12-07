// shooting.js — shooting: power scales with momentum, and at 100% the shot is unsaveable.
// One job: turn a shot into a ball in flight, and decide whether the keeper stops it.

import { kickBall } from './ball.js';
import { PITCH } from './pitch.js';

// Aim at the far corner of the goal the shooter attacks; momentum adds power and lift.
// `momentum` defaults to the player's charge — away shots pass 0 (flat power, never unsaveable).
export function doShoot(S, aimUp, momentum) {
  const shooter = S.ball.owner;
  if (!shooter) return false;
  const mom = momentum === undefined ? S.momentum : momentum;
  const team = S.teams[shooter.team];
  const goalX = team.attack === 1 ? PITCH.rightGoalX : PITCH.leftGoalX;
  const cornerY = PITCH.cy + (aimUp ? -PITCH.goalHalf + 14 : PITCH.goalHalf - 14);
  const power = 520 + mom * 4.2;           // 520 at 0% momentum, 940 at 100%
  const lift = 60 + mom * 1.6;             // a shot at full momentum rises
  const unsaveable = mom >= 99;   // >=99, not ==100: momentum leaks 1.5/s, so a shot
  // taken "at 100%" is really at 99.9 by the time it leaves the boot
  kickBall(S.ball, goalX, cornerY, power, lift);
  S.shot = { shooter, unsaveable, t: 0, onTarget: true };
  S.stats.shots++;
  S.stats.shotsOn++;
  if (momentum === undefined) S.momentum = Math.max(0, S.momentum - 30); // shooting spends the charge
  if (unsaveable) S.banner = { text: 'UNSAVEABLE!', sub: 'Shot at 100% momentum', until: S.time + 1.4 };
  return true;
}

// The keeper dives when a shot is coming; he can only reach it inside his dive range.
export function keeperSave(S, keeper, dt) {
  const shot = S.shot;
  if (!shot || !S.ball.free) return false;
  const b = S.ball;
  // The keeper still dives — but at 100% momentum the shot is unsaveable by rule.
  const dy = (b.y - keeper.y) * 0.65;
  keeper.y += Math.max(-260 * dt, Math.min(260 * dt, dy));
  if (shot.unsaveable) return false;
  // Keeper tracks the ball's height line and dives toward it.
  const reach = 30;                            // his dive range on a saveable shot
  const nearLine = Math.abs(b.x - (keeper.team === 'home' ? PITCH.leftGoalX : PITCH.rightGoalX)) < 46;
  if (nearLine && Math.abs(b.y - keeper.y) < reach + 12 && b.z < 60) {
    // Saved: the ball is parried back into play, the keeper owns it.
    b.vx = -b.vx * 0.35; b.vy = (Math.random() - 0.5) * 260; b.vz = 0;
    S.shot = null;
    S.stats.saves = (S.stats.saves || 0) + 1;
    S.banner = { text: 'SAVED!', sub: 'The keeper got a hand to it', until: S.time + 1.2 };
    return true;
  }
  return false;
}
