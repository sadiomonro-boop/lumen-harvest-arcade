// render.js — draws one frame: nebula background, starfield, shards,
// pickups, enemies, bullets, the player ship, particles, floating score
// text, then the HUD and the state overlays. Nothing here mutates state.

import { VIEW_W, VIEW_H } from './state.js';
import { drawHud, drawTitle, drawPaused, drawGameOver } from './hud.js';

function drawBackground(ctx, game) {
  const g = ctx.createRadialGradient(640, 300, 60, 640, 360, 900);
  g.addColorStop(0, '#16224a');
  g.addColorStop(0.55, '#0b1130');
  g.addColorStop(1, '#05081a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Nebula blobs.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#2ec4b6';
  ctx.beginPath(); ctx.ellipse(220, 180, 260, 130, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b388ff';
  ctx.beginPath(); ctx.ellipse(1060, 520, 300, 150, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath(); ctx.ellipse(980, 150, 180, 90, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Starfield with a slow drift and twinkle.
  for (const s of game.stars) {
    const tw = 0.55 + 0.45 * Math.sin(game.time * 2 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // Arena edge glow.
  ctx.strokeStyle = 'rgba(125,255,178,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 100, VIEW_W - 12, VIEW_H - 106);
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.sin(s.phase) * 0.4);
  const pulse = 1 + 0.18 * Math.sin(s.phase * 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffe066';
  ctx.shadowColor = '#ffe066';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, pk) {
  ctx.save();
  ctx.translate(pk.x, pk.y + Math.sin(pk.phase) * 3);
  const blink = pk.life < 3 ? (Math.sin(pk.phase * 6) > 0 ? 1 : 0.35) : 1;
  ctx.globalAlpha = blink;
  ctx.fillStyle = pk.color;
  ctx.shadowColor = pk.color;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, pk.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b1130';
  ctx.beginPath();
  ctx.arc(0, 0, pk.radius - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pk.color;
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pk.type === 'life' ? '+1' : pk.type.slice(0, 2).toUpperCase(), 0, 1);
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(pk.label, 0, -pk.radius - 12);
  ctx.restore();
}

function drawEnemy(ctx, e, game) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : e.color;
  ctx.strokeStyle = e.dark;
  ctx.lineWidth = 3;
  ctx.shadowColor = e.color;
  ctx.shadowBlur = flash ? 4 : 14;
  if (e.type === 'drifter') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.phase * 0.4;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.62;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (e.type === 'dasher') {
    // Telegraph: a dashed line shows where the charge is going, so every
    // death has a clear, readable reason.
    if (e.state === 'aim' && game) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,159,28,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(game.player.x - e.x, game.player.y - e.y);
      ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.beginPath();
    ctx.moveTo(e.radius + 6, 0);
    ctx.lineTo(-e.radius * 0.7, e.radius * 0.75);
    ctx.lineTo(-e.radius * 0.35, 0);
    ctx.lineTo(-e.radius * 0.7, -e.radius * 0.75);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (e.state === 'aim') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(e.radius * 0.4, 0, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (e.type === 'splitter' || e.type === 'mini') {
    ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = e.dark;
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2); ctx.stroke();
  } else if (e.type === 'weaver') {
    ctx.beginPath();
    ctx.moveTo(0, -e.radius - 4);
    ctx.quadraticCurveTo(e.radius + 6, 0, 0, e.radius + 4);
    ctx.quadraticCurveTo(-e.radius - 6, 0, 0, -e.radius - 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Eyes — the nearest threat reads instantly.
  ctx.fillStyle = '#ffffff';
  const eyeOff = e.radius * 0.34;
  ctx.beginPath(); ctx.arc(-eyeOff, -e.radius * 0.12, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eyeOff, -e.radius * 0.12, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101020';
  ctx.beginPath(); ctx.arc(-eyeOff, -e.radius * 0.12, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eyeOff, -e.radius * 0.12, 1.7, 0, Math.PI * 2); ctx.fill();
  // Health pips for tough enemies.
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-e.radius, -e.radius - 12, e.radius * 2, 5);
    ctx.fillStyle = '#7dffb2';
    ctx.fillRect(-e.radius, -e.radius - 12, e.radius * 2 * (e.hp / e.maxHp), 5);
  }
  ctx.restore();
}

function drawPlayerShip(ctx, game) {
  const p = game.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(game.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  if (game.time < p.magnetUntil) {
    ctx.strokeStyle = 'rgba(179,136,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, p.radius + 22, 0, Math.PI * 2); ctx.stroke();
  }
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(125,255,178,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.rotate(p.angle);
  // Engine flame.
  const flame = 10 + p.thrust * 14 + Math.sin(game.time * 30) * 3;
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(-p.radius + 4, 7);
  ctx.lineTo(-p.radius - flame, 0);
  ctx.lineTo(-p.radius + 4, -7);
  ctx.closePath();
  ctx.fill();
  // Hull.
  const hull = ctx.createLinearGradient(-p.radius, 0, p.radius, 0);
  hull.addColorStop(0, '#2ec4b6');
  hull.addColorStop(1, '#7dffb2');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#e8fff2';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#2ec4b6';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(p.radius + 10, 0);
  ctx.lineTo(-p.radius, p.radius * 0.8);
  ctx.lineTo(-p.radius * 0.45, 0);
  ctx.lineTo(-p.radius, -p.radius * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b1130';
  ctx.beginPath(); ctx.arc(2, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Aim reticle at the mouse.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,224,102,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(game.mouse.x, game.mouse.y, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(game.mouse.x - 18, game.mouse.y); ctx.lineTo(game.mouse.x - 8, game.mouse.y);
  ctx.moveTo(game.mouse.x + 8, game.mouse.y); ctx.lineTo(game.mouse.x + 18, game.mouse.y);
  ctx.moveTo(game.mouse.x, game.mouse.y - 18); ctx.lineTo(game.mouse.x, game.mouse.y - 8);
  ctx.moveTo(game.mouse.x, game.mouse.y + 8); ctx.lineTo(game.mouse.x, game.mouse.y + 18);
  ctx.stroke();
  ctx.restore();
}

export function drawFrame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(ctx, game);
  for (const s of game.shards) drawShard(ctx, s);
  for (const pk of game.pickups) drawPickup(ctx, pk);
  for (const e of game.enemies) drawEnemy(ctx, e, game);
  for (const b of game.bullets) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,224,102,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.shadowColor = '#ffe066';
    ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (game.mode !== 'title') drawPlayerShip(ctx, game);
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (game.flash > 0) {
    ctx.fillStyle = 'rgba(255,93,115,' + (game.flash * 0.5) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.mode !== 'title') drawHud(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'paused') drawPaused(ctx, game);
  if (game.mode === 'over') drawGameOver(ctx, game);
}
