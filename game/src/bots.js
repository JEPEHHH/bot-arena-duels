// Bot definitions for BotArena
// Each bot has a name, color, and a decide() function that returns a move.
// decide(state) receives the full game state and returns { dx, dy, fire, aimX, aimY }
// dx, dy: movement direction (-1..1), fire: boolean, aimX/aimY: target position

export const BOTS = {
  berserker: {
    name: 'Berserker',
    color: '#ff5252',
    describe: 'Charges headfirst into battle, firing wildly.',
    decide(state) {
      const me = state.bots[state.turn];
      // Find nearest enemy
      let nearest = null, nearDist = Infinity;
      for (const b of state.bots) {
        if (b === me || b.hp <= 0) continue;
        const d = dist(me.x, me.y, b.x, b.y);
        if (d < nearDist) { nearDist = d; nearest = b; }
      }
      if (!nearest) return { dx: 0, dy: 0, fire: false, aimX: me.x, aimY: me.y };
      const dx = (nearest.x - me.x) / nearDist;
      const dy = (nearest.y - me.y) / nearDist;
      return {
        dx: dx * 0.9,
        dy: dy * 0.9,
        fire: nearDist < 350,
        aimX: nearest.x,
        aimY: nearest.y
      };
    }
  },

  sentinel: {
    name: 'Sentinel',
    color: '#448aff',
    describe: 'Holds the center, fires precisely at threats.',
    decide(state) {
      const me = state.bots[state.turn];
      const cx = state.arenaW / 2, cy = state.arenaH / 2;
      // Move toward center
      const toCx = (cx - me.x) / state.arenaW;
      const toCy = (cy - me.y) / state.arenaH;
      let nearest = null, nearDist = Infinity;
      for (const b of state.bots) {
        if (b === me || b.hp <= 0) continue;
        const d = dist(me.x, me.y, b.x, b.y);
        if (d < nearDist) { nearDist = d; nearest = b; }
      }
      let fire = false, ax = me.x, ay = me.y;
      if (nearest && nearDist < 300) {
        fire = true;
        ax = nearest.x;
        ay = nearest.y;
      }
      return {
        dx: toCx * 0.5,
        dy: toCy * 0.5,
        fire,
        aimX: ax,
        aimY: ay
      };
    }
  },

  flanker: {
    name: 'Flanker',
    color: '#69f0ae',
    describe: 'Circling tactics, attacks from unexpected angles.',
    decide(state) {
      const me = state.bots[state.turn];
      const cx = state.arenaW / 2, cy = state.arenaH / 2;
      // Orbit the center
      const angle = (me.x - cx) / state.arenaW * 3 + (me.y - cy) / state.arenaH * 2;
      const orbitX = Math.cos(angle + state.time * 0.5) * 0.6;
      const orbitY = Math.sin(angle + state.time * 0.5) * 0.6;
      // Find enemies to target
      let targets = [];
      for (const b of state.bots) {
        if (b === me || b.hp <= 0) continue;
        targets.push(b);
      }
      if (targets.length === 0) return { dx: orbitX, dy: orbitY, fire: false, aimX: me.x, aimY: me.y };
      // Target the weakest
      const target = targets.reduce((a, b) => a.hp < b.hp ? a : b);
      return {
        dx: orbitX + (target.x - me.x) / dist(me.x, me.y, target.x, target.y) * 0.3,
        dy: orbitY + (target.y - me.y) / dist(me.x, me.y, target.x, target.y) * 0.3,
        fire: dist(me.x, me.y, target.x, target.y) < 320,
        aimX: target.x,
        aimY: target.y
      };
    }
  },

  sniper: {
    name: 'Sniper',
    color: '#ffd54f',
    describe: 'Keeps distance, lands precise shots.',
    decide(state) {
      const me = state.bots[state.turn];
      // Stay in a corner
      const corner = state.cornerIndex || 0;
      const corners = [
        { x: 80, y: 80 },
        { x: state.arenaW - 80, y: 80 },
        { x: 80, y: state.arenaH - 80 },
        { x: state.arenaW - 80, y: state.arenaH - 80 }
      ];
      const target = corners[corner % 4];
      // Find best target (closest)
      let nearest = null, nearDist = Infinity;
      for (const b of state.bots) {
        if (b === me || b.hp <= 0) continue;
        const d = dist(me.x, me.y, b.x, b.y);
        if (d < nearDist) { nearDist = d; nearest = b; }
      }
      const dx = (target.x - me.x) / state.arenaW;
      const dy = (target.y - me.y) / state.arenaH;
      let fire = false, ax = me.x, ay = me.y;
      if (nearest && nearDist < 400) {
        fire = true;
        ax = nearest.x;
        ay = nearest.y;
      }
      return {
        dx: dx * 0.4,
        dy: dy * 0.4,
        fire,
        aimX: ax,
        aimY: ay
      };
    }
  }
};

export const BOT_NAMES = Object.keys(BOTS);

function dist(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}
