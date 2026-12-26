// Duel engine: manages a single duel match
import { BOTS, BOT_NAMES } from './bots.js';
import { createArena, spawnProjectile, updateArena } from './arena.js';
import { createRandom, randInt } from './random.js';

export function createDuel(seed) {
  const rng = createRandom(seed);
  const arenaW = 800, arenaH = 600;
  const botCount = 4;
  // Pick 4 bots
  const names = [...BOT_NAMES];
  const picked = [];
  for (let i = 0; i < botCount; i++) {
    const idx = randInt(rng, 0, names.length - 1);
    picked.push(names[idx]);
    names.splice(idx, 1);
  }
  // Place bots in corners
  const corners = [
    { x: 100, y: 100 },
    { x: arenaW - 100, y: 100 },
    { x: 100, y: arenaH - 100 },
    { x: arenaW - 100, y: arenaH - 100 }
  ];
  const bots = picked.map((name, i) => ({
    id: name,
    name: BOTS[name].name,
    color: BOTS[name].color,
    hp: 100,
    maxHp: 100,
    x: corners[i].x,
    y: corners[i].y,
    fireCooldown: 0,
    alive: true
  }));
  // Assign corners to sniper
  bots.forEach((b, i) => {
    if (b.id === 'sniper') b.cornerIndex = i;
  });

  return {
    seed,
    bots,
    arena: createArena(arenaW, arenaH),
    arenaW,
    arenaH,
    turn: 0,
    time: 0,
    state: 'sealed', // 'sealed' -> 'fighting' -> 'done'
    moves: [], // collected sealed moves
    winner: null,
    history: [], // for replay
    over: false
  };
}

export function collectMove(duel, move) {
  // In sealed phase, collect moves from each bot
  duel.moves.push({ botId: duel.bots[duel.turn].id, move });
}

export function advanceTurn(duel) {
  duel.turn = (duel.turn + 1) % duel.bots.length;
  // Check if all bots have moved
  if (duel.turn === 0) {
    // Execute phase: reveal moves and fight
    executePhase(duel);
  }
}

function executePhase(duel) {
  duel.state = 'fighting';
  const moves = {};
  for (const m of duel.moves) {
    moves[m.botId] = m.move;
  }
  duel.moves = [];
  // Apply moves
  for (const bot of duel.bots) {
    if (bot.hp <= 0) continue;
    const move = moves[bot.id];
    if (!move) continue;
    // Move
    bot.x += move.dx * botSpeed() * (1/60);
    bot.y += move.dy * botSpeed() * (1/60);
    // Clamp to arena
    bot.x = Math.max(BOT_RADIUS, Math.min(duel.arenaW - BOT_RADIUS, bot.x));
    bot.y = Math.max(BOT_RADIUS, Math.min(duel.arenaH - BOT_RADIUS, bot.y));
    // Fire
    if (move.fire && bot.fireCooldown <= 0) {
      const dx = move.aimX - bot.x;
      const dy = move.aimY - bot.y;
      const d = Math.sqrt(dx*dx + dy*dy) || 1;
      spawnProjectile(duel.arena, bot.x, bot.y, dx/d, dy/d, bot.id);
      bot.fireCooldown = FIRE_COOLDOWN;
    }
    if (bot.fireCooldown > 0) bot.fireCooldown -= 1/60;
  }
  // Check wins
  const alive = duel.bots.filter(b => b.hp > 0);
  if (alive.length <= 1) {
    duel.winner = alive.length === 1 ? alive[0] : null;
    duel.over = true;
    duel.state = 'done';
  }
  // Record history
  duel.history.push({
    time: duel.time,
    bots: duel.bots.map(b => ({ id: b.id, hp: b.hp, x: b.x, y: b.y })),
    projectiles: duel.arena.projectiles.map(p => ({ x: p.x, y: p.y, owner: p.owner }))
  });
}

function botSpeed() { return 120; }
const FIRE_COOLDOWN = 0.8;
