// BotArena main entry point
import { SCREEN_TITLE, SCREEN_DUEL, SCREEN_RESULT, SCREEN_REPLAY, SCREEN_LEADERBOARD, SCREEN_DEV, SCREEN_VERSION, BEST_KEY } from './config.js';
import { createRandom, randInt } from './random.js';
import { createDuel, advanceTurn } from './duel.js';
import { createInput } from './input.js';
import { createRenderer, resize, draw } from './render.js';

// Boot
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const menu = document.getElementById('menu');
const info = document.getElementById('info');
const leaderboard = document.getElementById('leaderboard');

const input = createInput(canvas);

// Seeded random for consistency
const seedParam = Number.parseInt(new URLSearchParams(window.location.search).get('seed') || '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

// State
let screen = SCREEN_TITLE;
let duel = null;
let replay = null;
let leaderboardData = loadLeaderboard();
let devInfo = { version: '1.0.0' };
let versionInfo = { current: '1.0.0', comparison: 'v1.0.0 (initial)' };
let time = 0;
let lastTime = performance.now();
let menuButtons = {};

// Menu button setup
function setupMenuButtons() {
  menu.classList.remove('hidden');
  info.classList.add('hidden');
  leaderboard.classList.add('hidden');
  const buttons = menu.querySelectorAll('button');
  buttons.forEach(btn => {
    btn.onclick = () => {
      const id = btn.id;
      if (id === 'btn-start') {
        startDuel();
      } else if (id === 'btn-replay') {
        startReplay();
      } else if (id === 'btn-leaderboard') {
        screen = SCREEN_LEADERBOARD;
        updateDisplay();
      } else if (id === 'btn-dev') {
        screen = SCREEN_DEV;
        updateDisplay();
      } else if (id === 'btn-version') {
        screen = SCREEN_VERSION;
        updateDisplay();
      }
    };
  });
}

// Start duel
function startDuel() {
  menu.classList.add('hidden');
  info.classList.remove('hidden');
  screen = SCREEN_DUEL;
  duel = createDuel(seed);
  time = 0;
  updateInfo('Duel', `Seed: ${duel.seed} · Bots: ${duel.bots.map(b => b.name).join(', ')}`);
  status.textContent = 'Duel starting...';
}

// Start replay
function startReplay() {
  menu.classList.add('hidden');
  info.classList.remove('hidden');
  if (duel && duel.history.length > 0) {
    replay = {
      history: duel.history,
      arenaW: duel.arenaW,
      arenaH: duel.arenaH,
      frameIndex: 0
    };
    screen = SCREEN_REPLAY;
    updateInfo('Replay', `Seed: ${duel.seed} · Frames: ${replay.history.length}`);
  } else {
    // Go back to menu
    menu.classList.remove('hidden');
    info.classList.add('hidden');
    screen = SCREEN_TITLE;
  }
  updateDisplay();
}

// Update info panel
function updateInfo(title, content) {
  document.getElementById('info-title').textContent = title;
  document.getElementById('info-content').textContent = content;
}

// Update display
function updateDisplay() {
  const renderer = createRenderer(canvas);
  resize(canvas);

  if (screen === SCREEN_DUEL && duel) {
    document.getElementById('info-title').textContent = 'Live Duel';
    document.getElementById('info-content').textContent =
      `Seed: ${duel.seed} · Turn: ${duel.turn} · Time: ${duel.time.toFixed(1)}s · Alive: ${duel.bots.filter(b => b.hp > 0).length}`;
  }
  if (screen === SCREEN_LEADERBOARD) {
    const lbContent = document.getElementById('lb-content');
    lbContent.innerHTML = leaderboardData.map((e, i) =>
      `<div style="display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid #1a2a3a">
        <span style="color:${i === 0 ? '#ffd54f' : i === 1 ? '#c0c0c0' : i === 2 ? '#cd7f32' : '#8899bb'};font-weight:${i === 0 ? 'bold' : 'normal'}">#${i+1} ${e.name}</span>
        <span style="color:#4fc3f7">${e.wins} wins</span>
      </div>`
    ).join('');
    leaderboard.classList.remove('hidden');
  } else {
    leaderboard.classList.add('hidden');
  }
  draw(renderer.ctx, { time }, screen, duel, replay, leaderboardData, devInfo, versionInfo);
}

// Game loop
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  time += dt;

  if (screen === SCREEN_DUEL && duel && !duel.over) {
    // Update duel
    duel.time += dt;
    // Check if sealed phase is done
    if (duel.state === 'sealed') {
      // Auto-advance turns (bots are AI, so we simulate their moves)
      advanceTurn(duel);
      if (duel.state === 'fighting') {
        // Run fight for a few steps
        for (let i = 0; i < 60 && !duel.over; i++) {
          updateFight(duel, dt);
        }
      }
    } else if (duel.state === 'fighting') {
      updateFight(duel, dt);
    }
    // Check if done
    if (duel.over) {
      screen = SCREEN_RESULT;
      status.textContent = duel.winner ? `Winner: ${duel.winner.name}!` : 'No survivors!';
      // Update leaderboard
      if (duel.winner) {
        const entry = leaderboardData.find(e => e.name === duel.winner.name);
        if (entry) entry.wins++;
        else leaderboardData.push({ name: duel.winner.name, wins: 1 });
        leaderboardData.sort((a, b) => b.wins - a.wins);
        saveLeaderboard(leaderboardData);
      }
    }
    updateDisplay();
  } else if (screen === SCREEN_REPLAY && replay) {
    // Advance replay frames
    if (replay.history.length > 0) {
      replay.frameIndex = (replay.frameIndex + 1) % replay.history.length;
    }
    updateDisplay();
  } else if (screen === SCREEN_TITLE) {
    updateDisplay();
  }
}

function updateFight(duel, dt) {
  const steps = Math.min(Math.floor(dt / (1/60)), 4);
  for (let s = 0; s < steps && !duel.over; s++) {
    // Move bots
    for (const bot of duel.bots) {
      if (bot.hp <= 0) continue;
      const move = getBotMove(duel, bot, time);
      bot.x += move.dx * 120 * (1/60);
      bot.y += move.dy * 120 * (1/60);
      bot.x = Math.max(18, Math.min(duel.arenaW - 18, bot.x));
      bot.y = Math.max(18, Math.min(duel.arenaH - 18, bot.y));
      if (move.fire && bot.fireCooldown <= 0) {
        const dx = move.aimX - bot.x;
        const dy = move.aimY - bot.y;
        const d = Math.sqrt(dx*dx + dy*dy) || 1;
        duel.arena.projectiles.push({
          x: bot.x, y: bot.y,
          dx: dx/d * 300,
          dy: dy/d * 300,
          owner: bot.id,
          life: 3.0,
          radius: 4
        });
        bot.fireCooldown = 0.8;
      }
      if (bot.fireCooldown > 0) bot.fireCooldown -= 1/60;
    }
    // Update projectiles
    for (let i = duel.arena.projectiles.length - 1; i >= 0; i--) {
      const p = duel.arena.projectiles[i];
      p.x += p.dx * (1/60);
      p.y += p.dy * (1/60);
      p.life -= 1/60;
      if (p.x < 0 || p.x > duel.arenaW || p.y < 0 || p.y > duel.arenaH || p.life <= 0) {
        duel.arena.projectiles.splice(i, 1);
        continue;
      }
      for (const bot of duel.bots) {
        if (bot.hp <= 0 || bot.id === p.owner) continue;
        const dx = p.x - bot.x, dy = p.y - bot.y;
        if (Math.sqrt(dx*dx + dy*dy) < 18 + 4) {
          bot.hp = Math.max(0, bot.hp - 25);
          duel.arena.projectiles.splice(i, 1);
          break;
        }
      }
    }
    // Check win
    const alive = duel.bots.filter(b => b.hp > 0);
    if (alive.length <= 1) {
      duel.winner = alive.length === 1 ? alive[0] : null;
      duel.over = true;
    }
    duel.time += 1/60;
  }
}

function getBotMove(duel, bot, time) {
  // Simplified bot AI
  const bots = duel.bots;
  // Find nearest enemy
  let nearest = null, nearDist = Infinity;
  for (const b of bots) {
    if (b === bot || b.hp <= 0) continue;
    const d = Math.sqrt((b.x - bot.x)**2 + (b.y - bot.y)**2);
    if (d < nearDist) { nearDist = d; nearest = b; }
  }
  // Bot-specific behavior
  if (bot.id === 'berserker') {
    if (nearest) {
      const dx = (nearest.x - bot.x) / nearDist;
      const dy = (nearest.y - bot.y) / nearDist;
      return { dx: dx * 0.9, dy: dy * 0.9, fire: nearDist < 350, aimX: nearest.x, aimY: nearest.y };
    }
    return { dx: 0, dy: 0, fire: false, aimX: bot.x, aimY: bot.y };
  } else if (bot.id === 'sentinel') {
    const cx = duel.arenaW / 2, cy = duel.arenaH / 2;
    const toCx = (cx - bot.x) / duel.arenaW;
    const toCy = (cy - bot.y) / duel.arenaH;
    if (nearest && nearDist < 300) {
      return { dx: toCx * 0.3, dy: toCy * 0.3, fire: true, aimX: nearest.x, aimY: nearest.y };
    }
    return { dx: toCx * 0.5, dy: toCy * 0.5, fire: false, aimX: bot.x, aimY: bot.y };
  } else if (bot.id === 'flanker') {
    const angle = (bot.x - duel.arenaW/2) / duel.arenaW * 3 + (bot.y - duel.arenaH/2) / duel.arenaH * 2;
    const orbitX = Math.cos(angle + time * 0.5) * 0.6;
    const orbitY = Math.sin(angle + time * 0.5) * 0.6;
    if (nearest) {
      const ndx = (nearest.x - bot.x) / nearDist;
      const ndy = (nearest.y - bot.y) / nearDist;
      return { dx: orbitX + ndx * 0.3, dy: orbitY + ndy * 0.3, fire: nearDist < 320, aimX: nearest.x, aimY: nearest.y };
    }
    return { dx: orbitX, dy: orbitY, fire: false, aimX: bot.x, aimY: bot.y };
  } else { // sniper
    const corner = bot.cornerIndex || 0;
    const corners = [
      { x: 80, y: 80 },
      { x: duel.arenaW - 80, y: 80 },
      { x: 80, y: duel.arenaH - 80 },
      { x: duel.arenaW - 80, y: duel.arenaH - 80 }
    ];
    const target = corners[corner % 4];
    const dx = (target.x - bot.x) / duel.arenaW;
    const dy = (target.y - bot.y) / duel.arenaH;
    if (nearest && nearDist < 400) {
      return { dx: dx * 0.2, dy: dy * 0.2, fire: true, aimX: nearest.x, aimY: nearest.y };
    }
    return { dx: dx * 0.4, dy: dy * 0.4, fire: false, aimX: bot.x, aimY: bot.y };
  }
}

// Leaderboard persistence
function loadLeaderboard() {
  try {
    const data = localStorage.getItem('botarena_leaderboard');
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveLeaderboard(data) {
  try {
    localStorage.setItem('botarena_leaderboard', JSON.stringify(data));
  } catch {}
}

// Handle click/keyboard for navigation
canvas.addEventListener('click', () => {
  if (screen === SCREEN_RESULT) {
    menu.classList.remove('hidden');
    info.classList.add('hidden');
    screen = SCREEN_TITLE;
    updateDisplay();
  } else if (screen === SCREEN_TITLE) {
    // Space/click starts duel
    startDuel();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (screen === SCREEN_RESULT) {
      menu.classList.remove('hidden');
      info.classList.add('hidden');
      screen = SCREEN_TITLE;
      updateDisplay();
    }
  }
});

// Initialize
setupMenuButtons();
updateDisplay();
requestAnimationFrame(frame);

// Handle screenshots via URL param
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  window.__shotReady = false;
  // Wait for render then signal
  setTimeout(() => { window.__shotReady = true; }, 500);
}
