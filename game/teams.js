// teams.js — the two sides: Harbour United (teal underdogs) vs Crown Athletic (crimson champions).
// One job: define the kits, the 5-a-side formations and the players that fill them.

export const TEAMS = {
  home: { key: 'home', name: 'HARBOUR', short: 'HAR', colour: '#12b5a5', trim: '#eafcff', attack: 1 },
  away: { key: 'away', name: 'CROWN', short: 'CRO', colour: '#e23b4e', trim: '#ffe9a8', attack: -1 },
};

// 5 outfield + 1 keeper. Home attacks right, away attacks left.
const FORMATION = [
  { role: 'keeper', x: 0.03, y: 0.50 },
  { role: 'defender', x: 0.24, y: 0.30 },
  { role: 'defender', x: 0.24, y: 0.70 },
  { role: 'midfield', x: 0.46, y: 0.42 },
  { role: 'midfield', x: 0.46, y: 0.58 },
  { role: 'forward', x: 0.66, y: 0.50 },
];

export function makePlayer(teamKey, i, pitch) {
  const team = TEAMS[teamKey];
  const spot = FORMATION[i];
  // Mirror the formation for the away side.
  const fx = team.attack === 1 ? spot.x : 1 - spot.x;
  return {
    team: teamKey, num: i + 1, role: spot.role,
    x: pitch.x + pitch.w * fx, y: pitch.y + pitch.h * spot.y,
    hx: pitch.x + pitch.w * fx, hy: pitch.y + pitch.h * spot.y, // home position
    vx: 0, vy: 0, r: spot.role === 'keeper' ? 15 : 13,
    stamina: 100, sprinting: false, hasBall: false,
    pressTime: 0, // how long an opponent has been touching the carrier
    dist: 0,
  };
}

export function makeTeams(pitch) {
  const players = [];
  for (let i = 0; i < 6; i++) players.push(makePlayer('home', i, pitch));
  for (let i = 0; i < 6; i++) players.push(makePlayer('away', i, pitch));
  return players;
}

export function kickoffSpots(players, pitch, concedingTeam) {
  // After a goal the conceding team restarts from the centre; everyone else resets.
  for (const p of players) {
    const spot = FORMATION[p.num - 1];
    const fx = TEAMS[p.team].attack === 1 ? spot.x : 1 - spot.x;
    p.x = pitch.x + pitch.w * fx;
    p.y = pitch.y + pitch.h * spot.y;
    p.vx = 0; p.vy = 0; p.hasBall = false; p.pressTime = 0;
  }
  return players;
}

export function drawPlayer(ctx, p, isControlled, t) {
  const team = TEAMS[p.team];
  const tired = p.stamina < 25;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * 0.85, p.r * 0.9, p.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
  }
  // Kit: circle with trim ring, number on top.
  const kit = p.role === 'keeper' ? (p.team === 'home' ? '#ff8c1a' : '#8a5cf6') : team.colour;
  ctx.fillStyle = kit;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 1.5, 0, Math.PI * 2); ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(p.x, p.y - 3, 5.5, 0, Math.PI * 2); ctx.fill();
  // Number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 6);
  // Tired marker: heavy legs show as a red tick under the player.
  if (tired && p.role !== 'keeper') {
    ctx.fillStyle = '#ff5a4e';
    ctx.fillRect(p.x - 8, p.y + p.r + 2, 16, 3);
  }
}
