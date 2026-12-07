// pitch.js — the floodlit pitch: dimensions, markings and the night-derby paint job.
// One job: know where everything on the field is, and draw the field itself.

export const PITCH = {
  x: 48, y: 64, w: 1184, h: 592,          // playable grass
  cx: 640, cy: 360,                        // centre spot
  goalHalf: 62,                            // goal mouth half-height
  goalDepth: 16,                           // how far the net sticks out
  leftGoalX: 48, rightGoalX: 1232,         // goal lines
};

export function goalMouth(side) {
  const gx = side === 'left' ? PITCH.leftGoalX : PITCH.rightGoalX;
  return { x: gx, y: PITCH.cy - PITCH.goalHalf, w: PITCH.goalDepth, h: PITCH.goalHalf * 2 };
}

// The boards keep the ball live (5-a-side street rules: no throw-ins).
export function insidePitch(x, y, r) {
  return x > PITCH.x + r && x < PITCH.x + PITCH.w - r &&
         y > PITCH.y + r && y < PITCH.y + PITCH.h - r;
}

export function drawPitch(ctx) {
  const { x, y, w, h, cx, cy } = PITCH;
  // Night grass: mowing stripes, darkened at the edges under the floodlights.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a37' : '#227f3c';
    ctx.fillRect(x + (w / 12) * i, y, w / 12 + 1, h);
  }
  // Floodlight glow in the four corners.
  const glow = ctx.createRadialGradient(cx, cy, 180, cx, cy, 720);
  glow.addColorStop(0, 'rgba(255,244,180,0.10)');
  glow.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(cx, y); ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes, six-yard boxes, penalty spots, arcs.
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? x : x + w;
    const dir = side === 'left' ? 1 : -1;
    ctx.strokeRect(side === 'left' ? x : x + w - 150, cy - 130, 150, 260);
    ctx.strokeRect(side === 'left' ? x : x + w - 62, cy - 74, 62, 148);
    ctx.beginPath(); ctx.arc(gx + dir * 104, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 104, cy, 52, side === 'left' ? -0.9 : Math.PI - 0.9, side === 'left' ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [ax, ay, a0, a1] of [[x, y, 0, Math.PI / 2], [x + w, y, Math.PI / 2, Math.PI], [x + w, y + h, Math.PI, Math.PI * 1.5], [x, y + h, Math.PI * 1.5, Math.PI * 2]]) {
    ctx.beginPath(); ctx.arc(ax, ay, 14, a0, a1); ctx.stroke();
  }
}

export function drawGoals(ctx) {
  for (const side of ['left', 'right']) {
    const m = goalMouth(side);
    const nx = side === 'left' ? m.x - m.w : m.x;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(nx, m.y, m.w, m.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(nx, m.y + (m.h / 4) * i); ctx.lineTo(nx + m.w, m.y + (m.h / 4) * i); ctx.stroke();
    }
    // Posts + crossbar.
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y); ctx.lineTo(m.x, m.y + m.h);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(m.x, m.y + m.h, 5, 0, Math.PI * 2); ctx.fill();
  }
}
