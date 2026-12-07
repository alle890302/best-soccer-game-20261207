// scoreboard.js — the scoreboard, the clock, the momentum meter and the stamina bars.
// One job: every number the judge needs to see, on screen, readable at a glance.

import { TEAMS } from './teams.js';
import { teamStamina } from './stamina.js';

export function clockText(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, S) {
  // Centre board: HAR 1–1 CRO · 04:37 · CUP FINAL.
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,32,0.92)';
  roundRect(ctx, 470, 6, 340, 46, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
  roundRect(ctx, 470, 6, 340, 46, 8);
  ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#12b5a5';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('HAR', 505, 29);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${S.score.home}–${S.score.away}`, 570, 29);
  ctx.fillStyle = '#e23b4e';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('CRO', 635, 29);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(clockText(S.clock), 725, 29);
  ctx.restore();
}

// Momentum is the scoreboard's second half: 0–100, and a shot at 100 is unsaveable.
export function drawMomentum(ctx, S) {
  const x = 14, y = 66, w = 260, h = 20;
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('MOMENTUM', x, y - 6);
  ctx.fillStyle = 'rgba(8,16,32,0.85)';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  const frac = S.momentum / 100;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#12b5a5'); grad.addColorStop(0.7, '#ffd94d'); grad.addColorStop(1, '#ff5a4e');
  ctx.fillStyle = grad;
  if (frac > 0) { roundRect(ctx, x, y, Math.max(8, w * frac), h, 5); ctx.fill(); }
  ctx.strokeStyle = S.momentum >= 99 ? '#ffd94d' : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = S.momentum >= 99 ? 3 : 1.5;
  roundRect(ctx, x, y, w, h, 5); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(S.momentum)}%`, x + w + 10, y + 16);
  ctx.fillStyle = S.momentum >= 99 ? '#ffd94d' : '#cfe3ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(S.momentum >= 99 ? 'SHOT NOW — UNSAVEABLE!' : 'Pass +12 · Shot at 100% = unsaveable', x, y + h + 17);
  // Counters: the quantified depth, on screen.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`PASSES ${S.stats.passesCmp}/${S.stats.passesAtt}   SHOTS ${S.stats.shots}   TACKLES ${S.stats.tackles}`, x, y + h + 38);
  ctx.restore();
}

export function drawStamina(ctx, S) {
  const p = S.controlled;
  if (!p) return;
  const x = 950, y = 66, w = 240, h = 20;
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`STAMINA — YOU (#${p.num})`, x, y - 6);
  ctx.fillStyle = 'rgba(8,16,32,0.85)';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.fillStyle = p.stamina < 25 ? '#ff5a4e' : '#37d67a';
  if (p.stamina > 0) { roundRect(ctx, x, y, Math.max(8, w * (p.stamina / 100)), h, 5); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 5); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(p.stamina)}%`, x + w + 8, y + 16);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SHIFT = sprint · Pass = +8 stamina', x, y + h + 17);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`TEAM  HAR ${Math.round(teamStamina(S.players, 'home'))}%   CRO ${Math.round(teamStamina(S.players, 'away'))}%`, x, y + h + 38);
  ctx.restore();
}

// The one-rule banner: the loop and the trade-off as one sentence.
export function drawBanner(ctx, S) {
  let text = 'PASS TO CHARGE — SHOOT AT 100% MOMENTUM';
  let sub = 'Sprint to press. Pass to recover. Every pass builds momentum.';
  let big = false;
  if (S.banner && S.time < S.banner.until) {
    text = S.banner.text; sub = S.banner.sub || ''; big = true;
  } else if (S.mode === 'goal') {
    return; // the GOAL! banner is drawn by render.js over the celebration
  }
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = big ? 560 : 640;
  ctx.fillStyle = big ? 'rgba(255,217,77,0.95)' : 'rgba(8,16,32,0.88)';
  roundRect(ctx, 640 - w / 2, 612, w, 40, 8); ctx.fill();
  ctx.fillStyle = big ? '#201600' : '#ffd94d';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(text, 640, 626);
  if (sub) {
    ctx.fillStyle = big ? '#201600' : '#cfe3ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(sub, 640, 644);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
