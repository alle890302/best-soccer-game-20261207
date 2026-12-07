// render.js — the render pass: crowd, pitch, players, ball, HUD, and the big moments.
// One job: turn the game state into one frame, in draw order.

import { drawPitch, drawGoals } from './pitch.js';
import { drawPlayer, TEAMS } from './teams.js';
import { drawBall } from './ball.js';
import { drawCrowd, drawConfetti } from './crowd.js';
import { drawScoreboard, drawMomentum, drawStamina, drawBanner, roundRect, clockText } from './scoreboard.js';

export function render(ctx, S) {
  ctx.clearRect(0, 0, 1280, 720);
  ctx.fillStyle = '#081020';
  ctx.fillRect(0, 0, 1280, 720);
  drawCrowd(ctx, S.crowd, S.time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPassArrow(ctx, S);
  for (const p of S.players) drawPlayer(ctx, p, p === S.controlled && S.mode !== 'title', S.time);
  drawBall(ctx, S.ball);
  if (S.mode === 'title') { drawTitle(ctx, S); return; }
  if (S.mode === 'fulltime') { drawFullTime(ctx, S); return; }  // ledger replaces the HUD
  drawScoreboard(ctx, S);
  drawMomentum(ctx, S);
  drawStamina(ctx, S);
  drawBanner(ctx, S);
  if (S.mode === 'goal') { drawGoalBanner(ctx, S); drawConfetti(ctx, S.crowd); }
}

// A through-ball shows its line: the pass visibly travels to a point.
export function drawPassArrow(ctx, S) {
  const f = S.passFlight;
  if (!f) return;
  ctx.save();
  ctx.strokeStyle = f.through ? '#ffd94d' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(S.ball.x, S.ball.y);
  ctx.lineTo(f.target.x, f.target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.through ? 'THROUGH BALL!' : 'ONE-TWO!', (S.ball.x + f.target.x) / 2, (S.ball.y + f.target.y) / 2 - 14);
  ctx.restore();
}

export function drawGoalBanner(ctx, S) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Narrow band: both goals stay visible so the ball crossing the line can be seen.
  ctx.fillStyle = 'rgba(8,16,32,0.72)';
  ctx.fillRect(150, 250, 980, 170);
  const pulse = 1 + Math.sin(S.time * 6) * 0.04;
  ctx.translate(640, 315);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(S.goalText || '', 640, 378);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('The Harbour End erupts — confetti over the stands', 640, 406);
  ctx.restore();
}

export function drawTitle(ctx, S) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,32,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('CUP FINAL · 90TH MINUTE · 1–1', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('THE LAST TEN', 640, 240);
  ctx.fillStyle = '#12b5a5';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Harbour United vs Crown Athletic — 5-a-side, under the floodlights', 640, 310);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('STAMINA IS THE SCOREBOARD', 640, 372);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Sprint to press. Pass to recover. Every pass builds MOMENTUM 0–100.', 640, 404);
  ctx.fillText('A shot at 100% momentum is UNSAVEABLE. 90 seconds. 10:00 on the clock.', 640, 432);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS move · SHIFT sprint · SPACE pass · C shoot · CLICK pass that way', 640, 500);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  const blink = Math.sin(S.time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER TO KICK OFF', 640, 570);
  ctx.restore();
}

// The full-time ledger: the match report, with every number the game tracked.
export function drawFullTime(ctx, S) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,32,0.86)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`FULL TIME  ${S.score.home}–${S.score.away}`, 640, 110);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const verdict = S.score.home > S.score.away ? 'HARBOUR WIN THE CUP — the underdogs do it in the last ten!'
    : S.score.home < S.score.away ? 'CROWN HOLD ON — the champions survive the last ten.'
    : 'DEAD LEVEL — the cup is shared after a 1–1 war.';
  ctx.fillText(verdict, 640, 168);
  const st = S.stats;
  const rows = [
    ['Passes completed', `${st.passesCmp} / ${st.passesAtt}  (${st.passesAtt ? Math.round((st.passesCmp / st.passesAtt) * 100) : 0}%)`],
    ['Shots  ·  on target', `${st.shots}  ·  ${st.shotsOn}`],
    ['Tackles won (press)', `${st.tackles}`],
    ['Momentum peaks (hit 100%)', `${st.momentumPeaks}`],
    ['Stamina used (team)', `${Math.round(st.staminaUsed)} pts`],
    ['Distance covered', `${(st.distance / 1000).toFixed(2)} km`],
    ['Sprint distance', `${Math.round(st.sprintDist)} m`],
  ];
  ctx.font = '20px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 222 + i * 40;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.0)';
    ctx.fillRect(390, y - 18, 500, 36);
    ctx.fillStyle = '#cfe3ff'; ctx.textAlign = 'left';
    ctx.fillText(label, 410, y);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
    ctx.fillText(value, 870, y);
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R TO PLAY AGAIN', 640, 540);
  ctx.restore();
}
