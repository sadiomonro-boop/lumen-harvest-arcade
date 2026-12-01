// main.js — game loop, input, collisions and the ?shot= screenshot
// presets. This is the only module that wires the others together:
// state -> player/enemies/waves/pickups update -> collisions -> render.

import { VIEW_W, VIEW_H, createGame, resetRun, addScore, registerKill, burst, distance } from './state.js';
import { createAudio } from './audio.js';
import { updatePlayer, damagePlayer } from './player.js';
import { updateEnemies, splitEnemy } from './enemies.js';
import { startWave, updateWaves, updateBetweenWaves } from './waves.js';
import { dropShard, dropPowerup, updatePickups } from './pickups.js';
import { drawFrame } from './render.js';
import { spawnEnemy } from './enemies.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
const audio = createAudio();
window.__lumenGame = game;
window.__lumenAudio = audio;

function toCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

window.addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
    event.preventDefault();
  }
  audio.ensure();
  if (event.repeat) return;
  game.keys.add(event.code);
  if (event.code === 'Enter') {
    if (game.mode === 'title' || game.mode === 'over') startGame();
  }
  if (event.code === 'KeyR' && game.mode === 'over') startGame();
  if (event.code === 'KeyP') {
    if (game.mode === 'playing') game.mode = 'paused';
    else if (game.mode === 'paused') game.mode = 'playing';
  }
  if (event.code === 'KeyM') audio.toggleMute();
});

window.addEventListener('keyup', (event) => {
  game.keys.delete(event.code);
});

canvas.addEventListener('mousemove', (event) => {
  const pos = toCanvasCoords(event);
  game.mouse.x = pos.x;
  game.mouse.y = pos.y;
});

canvas.addEventListener('mousedown', (event) => {
  audio.ensure();
  const pos = toCanvasCoords(event);
  game.mouse.x = pos.x;
  game.mouse.y = pos.y;
  game.mouse.down = true;
  if (game.mode === 'title' || game.mode === 'over') startGame();
});

window.addEventListener('mouseup', () => {
  game.mouse.down = false;
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

function startGame() {
  audio.ensure();
  resetRun(game);
  startWave(game, 1, audio);
}

function killEnemy(enemy, index) {
  addScore(game, enemy.score, enemy.x, enemy.y, '');
  registerKill(game);
  burst(game, enemy.x, enemy.y, enemy.color, 16, 220);
  burst(game, enemy.x, enemy.y, '#ffe066', 6, 140);
  dropShard(game, enemy.x, enemy.y);
  if (Math.random() < 0.5) dropShard(game, enemy.x + 14, enemy.y - 10);
  if (enemy.type === 'splitter') splitEnemy(game, enemy);
  const dropRoll = Math.random();
  if (dropRoll < 0.11) dropPowerup(game, enemy.x, enemy.y);
  game.enemies.splice(index, 1);
  audio.kill(game.combo);
}

function updateCollisions() {
  // Bullets vs enemies.
  for (let bi = game.bullets.length - 1; bi >= 0; bi--) {
    const b = game.bullets[bi];
    let consumed = false;
    for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
      const e = game.enemies[ei];
      if (distance(b.x, b.y, e.x, e.y) < b.radius + e.radius) {
        e.hp -= b.damage;
        e.flash = 0.12;
        burst(game, b.x, b.y, '#ffffff', 4, 120);
        game.bullets.splice(bi, 1);
        consumed = true;
        if (e.hp <= 0) killEnemy(e, ei);
        break;
      }
    }
    if (consumed) continue;
  }
  // Enemies vs player.
  const p = game.player;
  for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
    const e = game.enemies[ei];
    if (distance(e.x, e.y, p.x, p.y) < e.radius + p.radius - 2) {
      if (damagePlayer(game, audio)) {
        burst(game, p.x, p.y, '#ff5d73', 18, 260);
        game.enemies.splice(ei, 1);
      }
    }
  }
}

function update(dt) {
  game.time += dt;
  if (game.bannerTimer > 0) game.bannerTimer -= dt;
  if (game.flash > 0) game.flash -= dt * 2;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 40);
  for (const s of game.stars) {
    s.y += s.speed * dt;
    if (s.y > VIEW_H) { s.y = -2; s.x = Math.random() * VIEW_W; }
  }
  for (const pt of game.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  for (const f of game.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) {
      game.combo = 0;
      game.multiplier = 1;
    }
  }
  if (game.mode !== 'playing') return;
  updatePlayer(game, audio, dt);
  updateEnemies(game, dt);
  updateWaves(game, audio, dt);
  updateBetweenWaves(game, audio, dt);
  updatePickups(game, audio, dt);
  for (const b of game.bullets) {
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  game.bullets = game.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < VIEW_W + 20 && b.y > 80 && b.y < VIEW_H + 20,
  );
  updateCollisions();
}

// ---- Staged screenshot presets (?shot=...) ----
// Each preset builds a known-good scene and FREEZES the simulation, so
// enemies cannot hurt the player mid-shot and the frame stays identical
// every time it is rendered. These are real renders of the live game.
function applyShotPreset(name) {
  resetRun(game);
  game.frozen = true;
  if (name === 'action') {
    game.mode = 'playing';
    game.score = 2450;
    game.wave = 2;
    game.lives = 3;
    game.combo = 7;
    game.multiplier = 2;
    game.comboTimer = 2.5;
    game.player.x = 560;
    game.player.y = 480;
    game.player.angle = -0.6;
    game.mouse.x = 900;
    game.mouse.y = 260;
    spawnEnemy(game, 'drifter', 880, 300);
    spawnEnemy(game, 'drifter', 760, 210);
    spawnEnemy(game, 'weaver', 1020, 380);
    spawnEnemy(game, 'dasher', 420, 240);
    spawnEnemy(game, 'splitter', 300, 420);
    game.bullets.push({ x: 640, y: 440, vx: 500, vy: -380, radius: 5, life: 1, damage: 1 });
    game.bullets.push({ x: 700, y: 400, vx: 520, vy: -360, radius: 5, life: 1, damage: 1 });
    dropShard(game, 700, 320);
    dropShard(game, 820, 460);
    dropShard(game, 950, 500);
    game.banner = 'WAVE 2';
    game.bannerTimer = 2.0;
  } else if (name === 'wave') {
    game.mode = 'playing';
    game.score = 8930;
    game.wave = 5;
    game.lives = 2;
    game.combo = 12;
    game.multiplier = 4;
    game.comboTimer = 2.8;
    game.player.x = 640;
    game.player.y = 520;
    game.player.angle = -1.2;
    game.player.shield = 1;
    game.mouse.x = 400;
    game.mouse.y = 200;
    spawnEnemy(game, 'drifter', 300, 220);
    spawnEnemy(game, 'drifter', 500, 180);
    spawnEnemy(game, 'weaver', 700, 240);
    spawnEnemy(game, 'weaver', 900, 200);
    spawnEnemy(game, 'dasher', 1050, 330);
    spawnEnemy(game, 'dasher', 200, 360);
    spawnEnemy(game, 'splitter', 420, 300);
    spawnEnemy(game, 'splitter', 850, 420);
    spawnEnemy(game, 'mini', 620, 280);
    spawnEnemy(game, 'mini', 760, 320);
    game.bullets.push({ x: 580, y: 470, vx: -300, vy: -560, radius: 5, life: 1, damage: 1 });
    game.bullets.push({ x: 610, y: 460, vx: -200, vy: -600, radius: 5, life: 1, damage: 1 });
    dropShard(game, 480, 380);
    dropShard(game, 780, 430);
    game.banner = 'WAVE 5 — SPLITTERS INBOUND';
    game.bannerTimer = 2.0;
  } else if (name === 'powerup') {
    game.mode = 'playing';
    game.score = 5120;
    game.wave = 3;
    game.lives = 3;
    game.combo = 9;
    game.multiplier = 3;
    game.comboTimer = 2.6;
    game.player.x = 620;
    game.player.y = 500;
    game.player.angle = -0.9;
    game.player.spreadUntil = game.time + 9;
    game.player.rapidUntil = game.time + 7;
    game.mouse.x = 880;
    game.mouse.y = 280;
    spawnEnemy(game, 'drifter', 860, 300);
    spawnEnemy(game, 'weaver', 1000, 360);
    spawnEnemy(game, 'dasher', 460, 260);
    dropPowerup(game, 760, 420, 'spread');
    dropPowerup(game, 540, 360, 'shield');
    dropShard(game, 700, 340);
    dropShard(game, 820, 480);
    dropShard(game, 940, 420);
    game.bullets.push({ x: 680, y: 460, vx: 420, vy: -480, radius: 5, life: 1, damage: 1 });
    game.bullets.push({ x: 700, y: 450, vx: 520, vy: -380, radius: 5, life: 1, damage: 1 });
    game.bullets.push({ x: 660, y: 470, vx: 320, vy: -540, radius: 5, life: 1, damage: 1 });
    game.floaters.push({ x: 620, y: 440, text: 'SPREAD SHOT  12s', life: 1.2, max: 1.2, color: '#ff9f1c' });
    game.banner = 'WAVE 3 — DASHERS INBOUND';
    game.bannerTimer = 1.6;
  } else if (name === 'gameover') {
    game.mode = 'over';
    game.score = 12840;
    game.best = 12840;
    game.wave = 6;
    game.lives = 0;
    game.kills = 87;
    game.player.x = 180;
    game.player.y = 620;
    game.banner = '';
    game.bannerTimer = 0;
    spawnEnemy(game, 'drifter', 420, 300);
    spawnEnemy(game, 'weaver', 880, 320);
    spawnEnemy(game, 'dasher', 700, 220);
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShotPreset(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) update(dt);
  else game.time += dt;
  drawFrame(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
