// pickups.js — light shards (score) and power-up capsules.
// Shards pay for risk: they drift toward the player only while the
// magnet is active, so collecting them means flying into danger.
// Capsules: SPREAD (triple shot), RAPID (fast fire), SHIELD (one free
// hit), MAGNET (shards fly to you), LIFE (a rare extra life).

import { VIEW_W, VIEW_H, rand, clamp, distance, addScore } from './state.js';

export const POWERUP_TYPES = ['spread', 'rapid', 'shield', 'magnet', 'life'];

export const POWERUP_INFO = {
  spread: { label: 'SPREAD SHOT', color: '#ff9f1c', seconds: 12 },
  rapid: { label: 'RAPID FIRE', color: '#2ec4b6', seconds: 12 },
  shield: { label: 'SHIELD', color: '#7dffb2', seconds: 0 },
  magnet: { label: 'MAGNET', color: '#b388ff', seconds: 12 },
  life: { label: '+1 LIFE', color: '#ff5d73', seconds: 0 },
};

export function dropShard(game, x, y) {
  game.shards.push({
    x: clamp(x, 20, VIEW_W - 20),
    y: clamp(y, 110, VIEW_H - 20),
    vx: rand(-40, 40),
    vy: rand(-40, 40),
    radius: 7,
    life: 12,
    value: 25,
    phase: rand(0, Math.PI * 2),
  });
}

export function dropPowerup(game, x, y, forcedType) {
  let type = forcedType;
  if (!type) {
    const roll = Math.random();
    if (roll < 0.05) type = 'life';
    else type = POWERUP_TYPES[Math.floor(Math.random() * 4)];
  }
  const info = POWERUP_INFO[type];
  game.pickups.push({
    type,
    x: clamp(x, 24, VIEW_W - 24),
    y: clamp(y, 116, VIEW_H - 24),
    radius: 16,
    life: 11,
    label: info.label,
    color: info.color,
    phase: rand(0, Math.PI * 2),
  });
}

export function applyPowerup(game, pickup, audio) {
  const p = game.player;
  const info = POWERUP_INFO[pickup.type];
  if (pickup.type === 'spread') p.spreadUntil = game.time + info.seconds;
  if (pickup.type === 'rapid') p.rapidUntil = game.time + info.seconds;
  if (pickup.type === 'magnet') p.magnetUntil = game.time + info.seconds;
  if (pickup.type === 'shield') p.shield = Math.min(3, p.shield + 1);
  if (pickup.type === 'life') game.lives = Math.min(5, game.lives + 1);
  game.floaters.push({
    x: p.x,
    y: p.y - 34,
    text: info.label + (pickup.type === 'life' ? '' : '  ' + info.seconds + 's'),
    life: 1.2,
    max: 1.2,
    color: info.color,
  });
  if (audio) audio.powerup();
}

export function updatePickups(game, audio, dt) {
  const p = game.player;
  const magnet = game.time < p.magnetUntil;
  for (const s of game.shards) {
    s.phase += dt * 4;
    s.life -= dt;
    if (magnet) {
      const d = distance(s.x, s.y, p.x, p.y) || 1;
      const pull = 520 * (1 - Math.min(1, d / 460));
      s.vx += ((p.x - s.x) / d) * pull * dt * 4;
      s.vy += ((p.y - s.y) / d) * pull * dt * 4;
    }
    s.vx *= 0.985;
    s.vy *= 0.985;
    s.x = clamp(s.x + s.vx * dt, 14, VIEW_W - 14);
    s.y = clamp(s.y + s.vy * dt, 104, VIEW_H - 14);
    if (distance(s.x, s.y, p.x, p.y) < p.radius + s.radius + 6) {
      s.life = 0;
      addScore(game, s.value, s.x, s.y, '');
      if (audio) audio.pickup();
    }
  }
  game.shards = game.shards.filter((s) => s.life > 0);
  for (const pk of game.pickups) {
    pk.phase += dt * 3;
    pk.life -= dt;
    if (distance(pk.x, pk.y, p.x, p.y) < p.radius + pk.radius + 6) {
      pk.life = 0;
      applyPowerup(game, pk, audio);
    }
  }
  game.pickups = game.pickups.filter((pk) => pk.life > 0);
}
