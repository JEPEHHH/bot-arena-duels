// Arena and projectile management
export function createArena(w, h) {
  return {
    w,
    h,
    projectiles: [],
    particles: []
  };
}

export function spawnProjectile(arena, x, y, dx, dy, owner) {
  arena.projectiles.push({
    x, y,
    dx: dx * PROJECTILE_SPEED,
    dy: dy * PROJECTILE_SPEED,
    owner,
    life: 3.0, // seconds before auto-destruct
    radius: PROJECTILE_RADIUS
  });
}

export function updateArena(arena, dt, bots, arenaW, arenaH) {
  // Move projectiles
  for (let i = arena.projectiles.length - 1; i >= 0; i--) {
    const p = arena.projectiles[i];
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.life -= dt;
    // Check bounds
    if (p.x < 0 || p.x > arenaW || p.y < 0 || p.y > arenaH || p.life <= 0) {
      arena.projectiles.splice(i, 1);
      continue;
    }
    // Check hit
    for (const bot of bots) {
      if (bot.hp <= 0 || bot.id === p.owner) continue;
      if (dist(p.x, p.y, bot.x, bot.y) < BOT_RADIUS + p.radius) {
        bot.hp = Math.max(0, bot.hp - DAMAGE_PER_HIT);
        spawnHitParticles(arena, p.x, p.y, bot.color);
        arena.projectiles.splice(i, 1);
        break;
      }
    }
  }
  // Update particles
  for (let i = arena.particles.length - 1; i >= 0; i--) {
    const pt = arena.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    pt.life2 -= dt;
    if (pt.life <= 0) arena.particles.splice(i, 1);
  }
}

function spawnHitParticles(arena, x, y, color) {
  for (let i = 0; i < 8; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 100;
    arena.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4 + Math.random() * 0.3,
      life2: 0.4 + Math.random() * 0.3,
      color,
      radius: 2 + Math.random() * 3
    });
  }
}

function dist(x1, y1, x2, y2) {
  return Math.sqrt((x2-x1)**2 + (y2-y1)**2);
}

const BOT_RADIUS = 18;
const PROJECTILE_RADIUS = 4;
const DAMAGE_PER_HIT = 25;
