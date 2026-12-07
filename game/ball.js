// ball.js — the ball: physics, spin, trail and the net.
// One job: how the ball moves, rolls and reads at speed.

export function makeBall(pitch) {
  return {
    x: pitch.cx, y: pitch.cy, z: 0, vz: 0,       // z = height above the grass (shots rise)
    vx: 0, vy: 0, r: 9,
    owner: null,                                  // player dribbling it, or null when loose
    free: true,
    trail: [],                                    // past positions, for the motion trail
    spin: 0,
  };
}

export function kickBall(ball, tx, ty, speed, lift) {
  // The kicker no longer has the ball once it leaves the boot. Clear the flag
  // HERE: takePossession only clears the CURRENT owner, and the ball is
  // ownerless in flight — so a pass/shot otherwise leaves the passer flagged
  // hasBall=true forever. Phantom "carriers" then dribble to the goal line
  // and pile up there, and click-pass runs out of targets (mates are filtered
  // by !hasBall), freezing the match with the ball stuck on the carrier.
  if (ball.owner) ball.owner.hasBall = false;
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.free = true;
}

export function updateBall(ball, dt, pitch) {
  if (ball.owner) {
    // Dribble: the ball rides a step ahead of its carrier.
    const o = ball.owner;
    ball.x = o.x + o.vx * 0.09;
    ball.y = o.y + o.vy * 0.09;
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  } else {
    const prevX = ball.x;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    if (ball.z > 0) ball.vz -= 520 * dt;           // gravity pulls a rising shot back down
    if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
    const fr = ball.z > 0 ? 0.55 : 0.32;          // rolling friction, less while airborne
    ball.vx *= Math.max(0, 1 - fr * dt);
    ball.vy *= Math.max(0, 1 - fr * dt);
    if (Math.hypot(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }
    // Goals: the ball counts the instant it crosses a goal line inside the mouth —
    // checked on the crossing (prev → new), so a fast shot can never skip the line.
    const inMouth = Math.abs(ball.y - pitch.cy) < 62;
    const rightLine = pitch.x + pitch.w, leftLine = pitch.x;
    if (inMouth && prevX <= rightLine && ball.x > rightLine) return 'goal-right';
    if (inMouth && prevX >= leftLine && ball.x < leftLine) return 'goal-left';
    // Boards: the goal lines are OPEN inside the mouth — the ball must be free to
    // cross them, so the side walls only bounce the ball OUTSIDE the mouth.
    // (The old code bounced at line-minus-radius, i.e. 9px inside the goal line,
    // and a shot could land in that strip and bounce instead of scoring.)
    // A ball already past a goal line inside the mouth settles in the net.
    if (inMouth) {
      if (ball.x > rightLine) { ball.x = Math.min(ball.x, rightLine + 14); ball.vx *= 0.6; }
      if (ball.x < leftLine) { ball.x = Math.max(ball.x, leftLine - 14); ball.vx *= 0.6; }
    } else {
      if (ball.x < pitch.x + ball.r) {
        ball.x = pitch.x + ball.r; ball.vx = Math.abs(ball.vx) * 0.7;
      }
      if (ball.x > pitch.x + pitch.w - ball.r) {
        ball.x = pitch.x + pitch.w - ball.r; ball.vx = -Math.abs(ball.vx) * 0.7;
      }
    }
    if (ball.y < pitch.y + ball.r) { ball.y = pitch.y + ball.r; ball.vy = Math.abs(ball.vy) * 0.7; }
    if (ball.y > pitch.y + pitch.h - ball.r) { ball.y = pitch.y + pitch.h - ball.r; ball.vy = -Math.abs(ball.vy) * 0.7; }
  }
  // Trail: keep the last 10 spots, only while the ball is moving fast.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 140) {
    ball.trail.unshift({ x: ball.x, y: ball.y - ball.z, a: 0.5 });
    if (ball.trail.length > 10) ball.trail.pop();
  } else if (ball.trail.length) {
    ball.trail.pop();
  }
  ball.spin += speed * dt * 0.02;
  return null;
}

export function drawBall(ctx, ball) {
  // Motion trail so the ball reads at speed in a still frame.
  for (let i = ball.trail.length - 1; i >= 0; i--) {
    const tp = ball.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${(tp.a * (1 - i / ball.trail.length)).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(tp.x, tp.y, ball.r * (1 - i / (ball.trail.length + 2)), 0, Math.PI * 2); ctx.fill();
  }
  const bx = ball.x, by = ball.y - ball.z;
  // Shadow on the grass (stays put while the ball rises).
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // The ball: white with a spinning black patch.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(bx, by, ball.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(bx, by, ball.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(bx + Math.cos(ball.spin) * 3.5, by + Math.sin(ball.spin) * 3.5, 3, 0, Math.PI * 2); ctx.fill();
}
