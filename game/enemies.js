// enemies.js — the four void-spore types and how each one moves.
// Drifter chases slowly, Dasher telegraphs then charges, Splitter breaks
// into two Minis, Weaver slides on a sine path. Distinct shapes and
// colours make each threat readable at a glance.

import { VIEW_W, VIEW_H, rand, clamp } from './state.js';

export const ENEMY_TYPES = {
  drifter: { hp: 1, speed: 78, radius: 20, score: 50, color: '#ff5d73', dark: '#8f1d2e' },
  dasher: { hp: 2, speed: 62, radius: 17, score: 100, color: '#ff9f1c', dark: '#8a5200' },
  splitter: { hp: 2, speed: 58, radius: 26, score: 120, color: '#b388ff', dark: '#4a2b8f' },
  weaver: { hp: 1, speed: 110, radius: 16, score: 80, color: '#2ec4b6', dark: '#0f5e56' },
  mini: { hp: 1, speed: 150, radius: 11, score: 30, color: '#d0a2ff', dark: '#4a2b8f' },
};

export function spawnEnemy(game, type, x, y) {
  const def = ENEMY_TYPES[type];
  let px = x;
  let py = y;
  if (px === undefined && py === undefined) {
    // One shared side roll per spawn, so the enemy always lands on an
    // arena edge. Two independent rolls could pair an X-edge with a
    // Y-edge and drop the enemy mid-arena, even on top of the player.
    const pos = pickEdgePosition();
    px = pos.x;
    py = pos.y;
  } else {
    if (px === undefined) px = pickEdgeX();
    if (py === undefined) py = pickEdgeY();
  }
  game.enemies.push({
    type,
    x: px,
    y: py,
    vx: 0,
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    score: def.score,
    color: def.color,
    dark: def.dark,
    speed: def.speed * rand(0.9, 1.15),
    phase: rand(0, Math.PI * 2),
    state: 'chase',
    stateTimer: rand(1.2, 2.4),
    flash: 0,
    seed: Math.random() * 1000,
  });
}

// One shared side roll (0=top, 1=bottom, 2=left, 3=right) used when a
// spawn supplies neither coordinate. Deriving both axes from the same
// side guarantees the enemy lands on an arena edge, never mid-arena.
function pickEdgePosition() {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: rand(40, VIEW_W - 40), y: 110 };
  if (side === 1) return { x: rand(40, VIEW_W - 40), y: VIEW_H - 30 };
  if (side === 2) return { x: 30, y: rand(120, VIEW_H - 40) };
  return { x: VIEW_W - 30, y: rand(120, VIEW_H - 40) };
}

function pickEdgeX() {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return rand(40, VIEW_W - 40);
  if (side === 1) return rand(40, VIEW_W - 40);
  if (side === 2) return 30;
  return VIEW_W - 30;
}

function pickEdgeY() {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return 110;
  if (side === 1) return VIEW_H - 30;
  if (side === 2) return rand(120, VIEW_H - 40);
  return rand(120, VIEW_H - 40);
}

export function pickWaveType(wave) {
  const roll = Math.random();
  if (wave >= 4 && roll < 0.16) return 'splitter';
  if (wave >= 3 && roll < 0.36) return 'dasher';
  if (wave >= 2 && roll < 0.58) return 'weaver';
  return 'drifter';
}

export function updateEnemies(game, dt) {
  const p = game.player;
  for (const e of game.enemies) {
    if (e.flash > 0) e.flash -= dt;
    e.phase += dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    if (e.type === 'drifter' || e.type === 'mini') {
      e.vx = nx * e.speed;
      e.vy = ny * e.speed;
    } else if (e.type === 'weaver') {
      const perpX = -ny;
      const perpY = nx;
      const sway = Math.sin(e.phase * 2.2) * 90;
      e.vx = nx * e.speed + perpX * sway;
      e.vy = ny * e.speed + perpY * sway;
    } else if (e.type === 'dasher') {
      e.stateTimer -= dt;
      if (e.state === 'chase') {
        e.vx = nx * e.speed;
        e.vy = ny * e.speed;
        if (e.stateTimer <= 0) {
          e.state = 'aim';
          e.stateTimer = 0.55;
        }
      } else if (e.state === 'aim') {
        e.vx *= 0.86;
        e.vy *= 0.86;
        if (e.stateTimer <= 0) {
          e.state = 'charge';
          e.stateTimer = 0.6;
          e.vx = nx * e.speed * 3.6;
          e.vy = ny * e.speed * 3.6;
        }
      } else {
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.stateTimer = rand(1.4, 2.6);
        }
      }
    } else if (e.type === 'splitter') {
      e.vx = nx * e.speed;
      e.vy = ny * e.speed * 0.9 + Math.sin(e.phase * 1.6) * 30;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = clamp(e.x, 16, VIEW_W - 16);
    e.y = clamp(e.y, 100, VIEW_H - 16);
  }
}

export function splitEnemy(game, enemy) {
  for (const off of [-0.7, 0.7]) {
    const a = Math.atan2(game.player.y - enemy.y, game.player.x - enemy.x) + off;
    const mini = {
      type: 'mini',
      x: enemy.x + Math.cos(a) * 18,
      y: enemy.y + Math.sin(a) * 18,
      vx: Math.cos(a) * 120,
      vy: Math.sin(a) * 120,
      hp: 1,
      maxHp: 1,
      radius: ENEMY_TYPES.mini.radius,
      score: ENEMY_TYPES.mini.score,
      color: ENEMY_TYPES.mini.color,
      dark: ENEMY_TYPES.mini.dark,
      speed: ENEMY_TYPES.mini.speed,
      phase: rand(0, Math.PI * 2),
      state: 'chase',
      stateTimer: 1,
      flash: 0,
      seed: Math.random() * 1000,
    };
    game.enemies.push(mini);
  }
}
