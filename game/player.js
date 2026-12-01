// player.js — movement, aiming and firing for the harvester ship.
// Keys are read with e.code (never e.key): WASD and arrows must both work
// in every keyboard layout, and e.key checks silently miss them.

import { VIEW_W, VIEW_H, PLAYER_SPEED, BULLET_SPEED, clamp, burst } from './state.js';

export function updatePlayer(game, audio, dt) {
  const p = game.player;
  let mx = 0;
  let my = 0;
  if (game.keys.has('KeyW') || game.keys.has('ArrowUp')) my -= 1;
  if (game.keys.has('KeyS') || game.keys.has('ArrowDown')) my += 1;
  if (game.keys.has('KeyA') || game.keys.has('ArrowLeft')) mx -= 1;
  if (game.keys.has('KeyD') || game.keys.has('ArrowRight')) mx += 1;
  if (mx !== 0 && my !== 0) {
    mx *= Math.SQRT1_2;
    my *= Math.SQRT1_2;
  }
  const targetVx = mx * PLAYER_SPEED;
  const targetVy = my * PLAYER_SPEED;
  const blend = Math.min(1, dt * 12);
  p.vx += (targetVx - p.vx) * blend;
  p.vy += (targetVy - p.vy) * blend;
  p.x = clamp(p.x + p.vx * dt, p.radius + 8, VIEW_W - p.radius - 8);
  p.y = clamp(p.y + p.vy * dt, 96, VIEW_H - p.radius - 8);
  p.thrust = Math.min(1, Math.sqrt(p.vx * p.vx + p.vy * p.vy) / PLAYER_SPEED);
  p.angle = Math.atan2(game.mouse.y - p.y, game.mouse.x - p.x);

  if (p.fireCooldown > 0) p.fireCooldown -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  const firing = game.mouse.down || game.keys.has('Space');
  if (firing && p.fireCooldown <= 0) {
    fireBullet(game, audio);
    const rapid = game.time < p.rapidUntil;
    // A hot combo (x3+) fires a touch faster: the streak itself is a reward.
    const comboBonus = game.multiplier >= 3 ? 0.9 : 1;
    p.fireCooldown = (rapid ? 0.11 : 0.19) * comboBonus;
  }
}

export function fireBullet(game, audio) {
  const p = game.player;
  game.shotsFired += 1;
  const spread = game.time < p.spreadUntil;
  const angles = spread ? [-0.22, 0, 0.22] : [0];
  for (const off of angles) {
    const a = p.angle + off;
    game.bullets.push({
      x: p.x + Math.cos(a) * (p.radius + 10),
      y: p.y + Math.sin(a) * (p.radius + 10),
      vx: Math.cos(a) * BULLET_SPEED,
      vy: Math.sin(a) * BULLET_SPEED,
      radius: 5,
      life: 1.4,
      damage: 1,
    });
  }
  if (audio) audio.shoot();
}

export function damagePlayer(game, audio) {
  const p = game.player;
  if (p.invuln > 0 || game.mode !== 'playing') return false;
  if (p.shield > 0) {
    p.shield -= 1;
    p.invuln = 1.2;
    game.shake = 10;
    game.flash = 0.25;
    burst(game, p.x, p.y, '#7dffb2', 12, 180);
    if (audio) audio.hit();
    return true;
  }
  game.lives -= 1;
  game.combo = 0;
  game.multiplier = 1;
  game.comboTimer = 0;
  p.invuln = 2.0;
  game.shake = 16;
  game.flash = 0.4;
  if (audio) audio.hurt();
  if (game.lives <= 0) {
    game.mode = 'over';
    if (game.score > game.best) game.best = game.score;
    if (audio) audio.gameOver();
  }
  return true;
}
