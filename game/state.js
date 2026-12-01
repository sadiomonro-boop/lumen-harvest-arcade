// state.js — the single game state object and its helpers.
// Every other module takes this object and reads or mutates it; nothing
// else holds gameplay state, so a staged screenshot preset only has to
// fill in this one object and freeze it.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PLAYER_RADIUS = 18;
export const PLAYER_SPEED = 340;
export const BULLET_SPEED = 640;
export const COMBO_WINDOW_S = 3.0;
export const MAX_LIVES = 3;

export function rand(min, max) {
  return min + Math.random() * (max - min);
}

export function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createGame() {
  const game = {
    mode: 'title', // 'title' | 'playing' | 'paused' | 'over'
    time: 0,
    frozen: false, // staged screenshot presets set this: render but never update
    score: 0,
    best: 0,
    lives: MAX_LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    kills: 0,
    shotsFired: 0,
    shake: 0,
    banner: '',
    bannerTimer: 0,
    flash: 0,
    player: {
      x: VIEW_W / 2,
      y: VIEW_H / 2 + 80,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: PLAYER_RADIUS,
      fireCooldown: 0,
      invuln: 0,
      shield: 0,
      spreadUntil: 0,
      rapidUntil: 0,
      magnetUntil: 0,
      thrust: 0,
    },
    bullets: [],
    enemies: [],
    shards: [],
    pickups: [],
    particles: [],
    floaters: [],
    stars: [],
    keys: new Set(),
    mouse: { x: VIEW_W / 2, y: VIEW_H / 2 - 120, down: false },
    waveState: { toSpawn: 0, spawnTimer: 0, betweenTimer: 0, active: false },
  };
  for (let i = 0; i < 110; i++) {
    game.stars.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      size: rand(0.6, 2.4),
      speed: rand(6, 42),
      twinkle: rand(0, Math.PI * 2),
    });
  }
  return game;
}

export function resetRun(game) {
  const stars = game.stars;
  const best = game.best;
  const fresh = createGame();
  fresh.stars = stars;
  fresh.best = best;
  for (const key of Object.keys(fresh)) game[key] = fresh[key];
  game.mode = 'playing';
  game.wave = 1;
  game.banner = 'WAVE 1 — HARVEST THE LIGHT';
  game.bannerTimer = 2.4;
}

export function waveClearBonus(wave) {
  return 100 * wave;
}

export function formatScore(score) {
  return String(Math.floor(score)).padStart(6, '0');
}

export function addScore(game, base, x, y, label) {
  const gained = base * game.multiplier;
  game.score += gained;
  game.floaters.push({
    x,
    y,
    text: (label ? label + ' ' : '') + '+' + gained,
    life: 0.9,
    max: 0.9,
    color: '#ffe066',
  });
  return gained;
}

export function registerKill(game) {
  game.kills += 1;
  game.combo += 1;
  game.comboTimer = COMBO_WINDOW_S;
  game.multiplier = 1 + Math.min(4, Math.floor(game.combo / 4));
}

export function burst(game, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = rand(speed * 0.3, speed);
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rand(0.3, 0.8),
      max: 0.8,
      size: rand(2, 5),
      color,
    });
  }
}
