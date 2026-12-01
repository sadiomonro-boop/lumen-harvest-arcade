// waves.js — wave flow: trickle spawns, clear bonus, short breather,
// then the next wave, harder. Difficulty rises through enemy count,
// speed and the mix of types (see enemies.pickWaveType).

import { pickWaveType, spawnEnemy } from './enemies.js';
import { waveClearBonus } from './state.js';

export function waveSize(wave) {
  return 6 + wave * 3;
}

export function startWave(game, wave, audio) {
  game.wave = wave;
  game.waveState.toSpawn = waveSize(wave);
  game.waveState.spawnTimer = 0.4;
  game.waveState.active = true;
  game.waveState.betweenTimer = 0;
  game.banner = 'WAVE ' + wave + (wave === 1 ? ' — HARVEST THE LIGHT' : wave === 2 ? ' — WEAVERS INBOUND' : wave === 3 ? ' — DASHERS INBOUND' : wave === 4 ? ' — SPLITTERS INBOUND' : '');
  game.bannerTimer = 2.4;
  if (audio) audio.waveHorn();
}

export function updateWaves(game, audio, dt) {
  const ws = game.waveState;
  if (!ws.active) return;
  if (ws.toSpawn > 0) {
    ws.spawnTimer -= dt;
    const interval = Math.max(0.45, 1.05 - game.wave * 0.07);
    if (ws.spawnTimer <= 0) {
      spawnEnemy(game, pickWaveType(game.wave));
      ws.toSpawn -= 1;
      ws.spawnTimer = interval;
    }
    return;
  }
  if (game.enemies.length === 0) {
    const bonus = waveClearBonus(game.wave);
    game.score += bonus;
    game.floaters.push({
      x: 640,
      y: 300,
      text: 'WAVE ' + game.wave + ' CLEAR  +' + bonus,
      life: 1.6,
      max: 1.6,
      color: '#7dffb2',
    });
    ws.active = false;
    ws.betweenTimer = 2.6;
    game.banner = 'WAVE ' + game.wave + ' CLEAR  +' + bonus;
    game.bannerTimer = 2.2;
  }
}

export function updateBetweenWaves(game, audio, dt) {
  const ws = game.waveState;
  if (ws.active) return;
  if (game.mode !== 'playing') return;
  ws.betweenTimer -= dt;
  if (ws.betweenTimer <= 0) startWave(game, game.wave + 1, audio);
}
