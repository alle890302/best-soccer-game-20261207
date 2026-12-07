// crowd.js — the crowd: two stands that watch the ball and erupt when it crosses the line.
// One job: the stands, the wave, the eruption and the confetti.

export function makeCrowd() {
  const fans = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 64; i++) {
      fans.push({
        x: 30 + i * 19.5 + (row % 2) * 9, top: row < 2,
        y: row === 0 ? 12 : row === 1 ? 32 : 694,
        c: Math.random() < 0.5 ? '#12b5a5' : Math.random() < 0.5 ? '#e23b4e' : '#ffd94d',
        ph: Math.random() * Math.PI * 2,
        jump: 0,
      });
    }
  }
  return { fans, excitement: 0, confetti: [] };
}

export function erupt(crowd) {
  crowd.excitement = 1;
  for (const f of crowd.fans) f.jump = 6 + Math.random() * 14;
  for (let i = 0; i < 160; i++) {
    crowd.confetti.push({
      x: 120 + Math.random() * 1040, y: 70 + Math.random() * 160,
      vx: (Math.random() - 0.5) * 90, vy: 40 + Math.random() * 120,
      c: ['#ffd94d', '#12b5a5', '#e23b4e', '#fff'][i % 4],
      s: 4 + Math.random() * 5, r: Math.random() * Math.PI,
    });
  }
}

export function updateCrowd(crowd, dt, ballX) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.45);
  for (const f of crowd.fans) {
    // The wave follows the ball: fans lean toward whichever end the play is at.
    const lean = (ballX - 640) / 640;
    f.waveX = lean * 4;
    if (f.jump > 0) f.jump = Math.max(0, f.jump - dt * 26);
  }
  for (const c of crowd.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 4;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.y < 730);
}

export function drawConfetti(ctx, crowd) {
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.r);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

export function drawCrowd(ctx, crowd, t) {
  // Stands.
  ctx.fillStyle = '#0d1b2e';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillRect(0, 664, 1280, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 52, 1280, 4);
  ctx.fillRect(0, 664, 1280, 4);
  // Floodlight masts.
  ctx.fillStyle = '#cfd8e3';
  for (const fx of [70, 1210]) {
    ctx.fillRect(fx - 2, 2, 4, 18);
    ctx.fillStyle = '#fff6b0';
    ctx.beginPath(); ctx.arc(fx, 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfd8e3';
  }
  for (const f of crowd.fans) {
    const bounce = Math.sin(t * 3 + f.ph) * 1.5 + f.jump * Math.sin(t * 9 + f.ph) * 0.4;
    const excite = crowd.excitement * 10;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x + (f.waveX || 0), f.y - bounce - excite * Math.abs(Math.sin(t * 6 + f.ph)), 4.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Confetti rain after a goal (drawn separately, over the banner).
  // "HARBOUR END" / "CROWN END" boards on the stands.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#12b5a5';
  ctx.fillText('◀ HARBOUR END', 14, 700);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e23b4e';
  ctx.fillText('CROWN END ▶', 1266, 700);
}
