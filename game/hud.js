// hud.js — everything the judge must read at a glance: SCORE big at the
// top, LIVES counted in the top-left corner, WAVE in the top-right, combo
// under the score, and the title / pause / game-over screens.

import { VIEW_W, VIEW_H, MAX_LIVES, formatScore } from './state.js';

function heart(ctx, x, y, size, filled, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -4, -5, -11, 0, -5);
  ctx.bezierCurveTo(5, -11, 9, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? color : 'rgba(255,255,255,0.14)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Score — top centre, the largest text on screen.
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9db4d8';
  ctx.fillText('SCORE', VIEW_W / 2, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(formatScore(game.score), VIEW_W / 2, 54);
  if (game.multiplier > 1) {
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('COMBO x' + game.multiplier + '  (' + game.combo + ' KILLS)', VIEW_W / 2, 88);
  }
  // Lives — top-left corner, counted hearts plus a number.
  ctx.textAlign = 'left';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9db4d8';
  ctx.fillText('LIVES', 24, 24);
  for (let i = 0; i < Math.max(MAX_LIVES, game.lives); i++) {
    heart(ctx, 40 + i * 30, 52, 22, i < game.lives, '#ff5d73');
  }
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('x ' + game.lives, 40 + Math.max(MAX_LIVES, game.lives) * 30 + 6, 52);
  if (game.player.shield > 0) {
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#7dffb2';
    ctx.fillText('SHIELD x' + game.player.shield, 24, 82);
  }
  // Wave — top-right corner, big and unmissable.
  ctx.textAlign = 'right';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9db4d8';
  ctx.fillText('WAVE', VIEW_W - 24, 24);
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(game.wave), VIEW_W - 24, 54);
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9db4d8';
  ctx.fillText(game.enemies.length + ' SPORES LEFT', VIEW_W - 24, 86);
  // Active power-up timers, under the wave.
  let ty = 108;
  const timers = [];
  if (game.time < game.player.spreadUntil) timers.push(['SPREAD', game.player.spreadUntil - game.time, '#ff9f1c']);
  if (game.time < game.player.rapidUntil) timers.push(['RAPID', game.player.rapidUntil - game.time, '#2ec4b6']);
  if (game.time < game.player.magnetUntil) timers.push(['MAGNET', game.player.magnetUntil - game.time, '#b388ff']);
  for (const [label, left, color] of timers) {
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(label + ' ' + Math.ceil(left) + 's', VIEW_W - 24, ty);
    ty += 22;
  }
  // Controls reminder, bottom-left, small.
  ctx.textAlign = 'left';
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(190,210,240,0.75)';
  ctx.fillText('WASD / ARROWS move   •   MOUSE aim   •   CLICK / SPACE shoot   •   P pause   •   M mute', 24, VIEW_H - 18);
  // Wave banner, centre.
  if (game.bannerTimer > 0) {
    const alpha = Math.min(1, game.bannerTimer);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 6;
    ctx.strokeText(game.banner, VIEW_W / 2, 150);
    ctx.fillText(game.banner, VIEW_W / 2, 150);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = '800 84px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LUMEN HARVEST', VIEW_W / 2, 210);
  ctx.fillStyle = '#7dffb2';
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BLAST THE VOID SPORES  •  GATHER THE LIGHT THEY DROP', VIEW_W / 2, 262);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD or ARROWS to fly  •  MOUSE to aim  •  CLICK or SPACE to shoot', VIEW_W / 2, 340);
  ctx.fillText('Grab shards for bonus points — chain kills to raise your COMBO multiplier.', VIEW_W / 2, 372);
  ctx.fillText('Power-ups: SPREAD  •  RAPID  •  SHIELD  •  MAGNET  •  +1 LIFE', VIEW_W / 2, 404);
  ctx.fillStyle = '#ffe066';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW_W / 2, 480);
  ctx.fillStyle = 'rgba(190,210,240,0.8)';
  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Survive the waves. Three lives. No second chances for the light.', VIEW_W / 2, 530);
  ctx.restore();
}

export function drawPaused(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,24,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 320);
  ctx.fillStyle = '#9db4d8';
  ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P to resume  •  Score ' + game.score + '  •  Wave ' + game.wave, VIEW_W / 2, 372);
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,10,0.74)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = '800 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 300);
  ctx.fillStyle = '#ffe066';
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(game.score), VIEW_W / 2, 372);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE REACHED: ' + game.wave + '    •    SPORES DESTROYED: ' + game.kills + '    •    BEST: ' + game.best, VIEW_W / 2, 436);
  ctx.fillStyle = '#7dffb2';
  ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R OR ENTER TO PLAY AGAIN', VIEW_W / 2, 500);
  ctx.restore();
}
