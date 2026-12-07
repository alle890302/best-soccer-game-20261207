// shots.js — screenshot staging: scripted states for the four screenshots.
// One job: pose the real game (same state, same render) for each shot.
// These are real renders of the game's own code — no editing, no compositing.

import { PITCH } from './pitch.js';
import { makeBall } from './ball.js';
import { kickoffSpots } from './teams.js';

// Spread the players into a believable mid-match shape around the ball.
function poseMatch(S, ballX, ballY) {
  kickoffSpots(S.players, PITCH, 'away');
  const b = S.ball;
  b.x = ballX; b.y = ballY;
  // Nudge players off their kickoff spots into a live shape.
  const nudges = [[-40, -90], [60, 70], [-90, 40], [110, -60], [-30, 110], [30, -120], [-70, -40], [80, 90], [-50, -70], [40, 30], [-110, 60], [90, -80]];
  S.players.forEach((p, i) => {
    p.x = Math.max(PITCH.x + 20, Math.min(PITCH.x + PITCH.w - 20, p.x + (nudges[i] ? nudges[i][0] : 0)));
    p.y = Math.max(PITCH.y + 20, Math.min(PITCH.y + PITCH.h - 20, p.y + (nudges[i] ? nudges[i][1] : 0)));
  });
  // Keepers stay on their lines.
  S.players[0].x = PITCH.x + 26; S.players[0].y = PITCH.cy + 10;
  S.players[6].x = PITCH.x + PITCH.w - 26; S.players[6].y = PITCH.cy - 20;
}

export function applyShot(S, name, helpers) {
  S.mode = 'playing';
  S.banner = null;
  S.goalText = '';
  S.passFlight = null;
  S.shot = null;
  if (name === 'cover') {
    S.score = { home: 1, away: 1 };
    S.clock = 277;                                    // 04:37 left — the last ten, deep in
    S.momentum = 64;
    S.stats = { passesAtt: 9, passesCmp: 8, passesLost: 1, shots: 3, shotsOn: 2, tackles: 4, saves: 1, momentumPeaks: 0, staminaUsed: 312, distance: 1420, sprintDist: 210 };
    poseMatch(S, 690, 330);
    const carrier = S.players[4];
    S.ball.owner = carrier; S.ball.free = false; carrier.hasBall = true;
    S.ball.x = carrier.x + 14; S.ball.y = carrier.y - 6;
    S.ball.trail = [{ x: 640, y: 330, a: 0.5 }, { x: 660, y: 332, a: 0.4 }, { x: 675, y: 331, a: 0.3 }];
    S.controlled = carrier;
    S.possession = 'home';
    S.players[3].stamina = 58; S.players[4].stamina = 71; S.players[10].stamina = 44;
    S.banner = { text: 'PASS TO CHARGE — SHOOT AT 100% MOMENTUM', sub: 'Sprint to press. Pass to recover. Every pass builds momentum.', until: 1e9 };
  } else if (name === 'buildup') {
    S.score = { home: 1, away: 1 };
    S.clock = 190;                                    // 03:10 left
    S.momentum = 82;
    S.stats = { passesAtt: 14, passesCmp: 13, passesLost: 1, shots: 4, shotsOn: 3, tackles: 6, saves: 1, momentumPeaks: 0, staminaUsed: 488, distance: 2210, sprintDist: 340 };
    poseMatch(S, 700, 300);
    const carrier = S.players[3];
    const target = S.players[5];                     // the forward, running in behind
    target.x = 1010; target.y = 300;
    S.ball.owner = null; S.ball.free = true;
    S.ball.x = 760; S.ball.y = 305;
    S.ball.vx = 420; S.ball.vy = -8;
    S.ball.trail = [{ x: 700, y: 300, a: 0.5 }, { x: 720, y: 302, a: 0.4 }, { x: 740, y: 303, a: 0.3 }];
    S.passFlight = { target, through: true, from: carrier, t: 0.3 };
    S.controlled = target;
    S.possession = 'home';
    S.players[3].stamina = 62; S.players[5].stamina = 88;
    S.banner = { text: 'THROUGH BALL — THE ONE-TWO OPENS THE DEFENCE', sub: 'Momentum 82% — one more pass and the shot is unsaveable.', until: 1e9 };
  } else if (name === 'goal') {
    S.score = { home: 2, away: 1 };
    S.clock = 96;                                     // 01:36 left
    S.momentum = 100;
    S.stats = { passesAtt: 17, passesCmp: 16, passesLost: 1, shots: 6, shotsOn: 5, tackles: 7, saves: 1, momentumPeaks: 1, staminaUsed: 610, distance: 2680, sprintDist: 430 };
    poseMatch(S, 1180, 330);
    S.ball.owner = null; S.ball.free = true;
    S.ball.x = 1228; S.ball.y = 322; S.ball.z = 12;
    S.ball.vx = 300; S.ball.vy = -20;
    S.ball.trail = [{ x: 1120, y: 340, a: 0.5 }, { x: 1150, y: 335, a: 0.4 }, { x: 1190, y: 328, a: 0.3 }];
    const keeper = S.players[6];
    keeper.x = PITCH.x + PITCH.w - 40; keeper.y = 400;   // beaten — diving the wrong way
    const scorer = S.players[5];
    scorer.x = 1080; scorer.y = 340;
    S.mode = 'goal';
    S.goalTimer = 2.0;
    S.goalText = 'HARBOUR LEAD 2–1 · 87TH MINUTE';
    S.controlled = scorer;
    S.possession = 'home';
    helpers.erupt(S.crowd);
    S.crowd.excitement = 1;
  } else if (name === 'fulltime') {
    S.score = { home: 2, away: 1 };
    S.clock = 0;
    S.momentum = 100;
    S.stats = { passesAtt: 21, passesCmp: 19, passesLost: 2, shots: 7, shotsOn: 6, tackles: 9, saves: 2, momentumPeaks: 2, staminaUsed: 764, distance: 3240, sprintDist: 512 };
    poseMatch(S, 640, 360);
    S.mode = 'fulltime';
    S.controlled = S.players[4];
  } else {
    return; // unknown shot name: leave the live game alone
  }
}
