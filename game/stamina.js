// stamina.js — stamina: sprint drains it, passes restore it, tired legs slow down.
// One job: the stamina model. The twist runs on it: stamina is the scoreboard.

export const STAMINA = { max: 100, sprintDrain: 22, walkRecover: 5, passRecover: 8, lowAt: 25 };

export function updateStamina(p, dt, sprinting, moving) {
  if (sprinting && moving && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
  } else if (!sprinting) {
    p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.walkRecover * dt);
  }
  p.sprinting = sprinting && moving;
}

// A completed pass restores the passer's legs — pass to recover.
export function recoverOnPass(p) {
  p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.passRecover);
}

// Tired legs: below 25 stamina a player runs at 65% speed.
export function staminaFactor(p) {
  return p.stamina < STAMINA.lowAt ? 0.65 : 1;
}

export function teamStamina(players, teamKey) {
  const team = players.filter((p) => p.team === teamKey);
  return team.reduce((s, p) => s + p.stamina, 0) / team.length;
}
