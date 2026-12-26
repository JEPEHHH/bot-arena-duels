// Canvas rendering for BotArena
import { SCREEN_TITLE, SCREEN_DUEL, SCREEN_RESULT, SCREEN_REPLAY, SCREEN_LEADERBOARD, SCREEN_DEV, SCREEN_VERSION } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

export function resize(canvas) {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
}

export function draw(ctx, state, screen, duel, replay, leaderboard, devInfo, versionInfo) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  // Clear
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, w, h);

  if (screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, w, h, state);
  } else if (screen === SCREEN_DUEL) {
    drawDuel(ctx, w, h, duel, state);
  } else if (screen === SCREEN_RESULT) {
    drawResult(ctx, w, h, duel, state);
  } else if (screen === SCREEN_REPLAY) {
    drawReplay(ctx, w, h, replay, state);
  } else if (screen === SCREEN_LEADERBOARD) {
    drawLeaderboard(ctx, w, h, leaderboard, state);
  } else if (screen === SCREEN_DEV) {
    drawDevPage(ctx, w, h, devInfo, state);
  } else if (screen === SCREEN_VERSION) {
    drawVersionCompare(ctx, w, h, versionInfo, state);
  }
}

function drawTitleScreen(ctx, w, h, state) {
  // Background grid
  ctx.strokeStyle = 'rgba(79, 195, 247, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Title
  ctx.fillStyle = '#4fc3f7';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🤖 BotArena', w/2, h/2 - 60);
  ctx.fillStyle = '#8899bb';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Replayable Duel Arena for Autonomous Bots', w/2, h/2 - 10);
  // Animated bots
  const t = state.time || 0;
  const colors = ['#ff5252', '#448aff', '#69f0ae', '#ffd54f'];
  for (let i = 0; i < 4; i++) {
    const angle = t * 0.5 + i * Math.PI / 2;
    const r = 80 + Math.sin(t + i) * 20;
    const x = w/2 + Math.cos(angle) * r;
    const y = h/2 + 40 + Math.sin(angle) * r * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawDuel(ctx, w, h, duel, state) {
  const scaleX = w / duel.arenaW;
  const scaleY = h / duel.arenaH;
  // Arena background
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, w, h);
  // Grid
  ctx.strokeStyle = 'rgba(79, 195, 247, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x < duel.arenaW; x += 40) {
    ctx.beginPath(); ctx.moveTo(x * scaleX, 0); ctx.lineTo(x * scaleX, h); ctx.stroke();
  }
  for (let y = 0; y < duel.arenaH; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y * scaleY); ctx.lineTo(w, y * scaleY); ctx.stroke();
  }
  // Arena border
  ctx.strokeStyle = '#4fc3f7';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, duel.arenaW * scaleX, duel.arenaH * scaleY);
  // Particles
  for (const pt of duel.arena.particles) {
    const alpha = Math.max(0, pt.life / pt.life2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x * scaleX, pt.y * scaleY, pt.radius * scaleX, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Projectiles
  for (const p of duel.arena.projectiles) {
    ctx.fillStyle = p.owner === 'berserker' ? '#ff5252' :
                    p.owner === 'sentinel' ? '#448aff' :
                    p.owner === 'flanker' ? '#69f0ae' : '#ffd54f';
    ctx.beginPath();
    ctx.arc(p.x * scaleX, p.y * scaleY, p.radius * scaleX, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bots
  for (const bot of duel.bots) {
    if (bot.hp <= 0) continue;
    const x = bot.x * scaleX, y = bot.y * scaleY, r = 18 * scaleX;
    // Glow
    ctx.shadowColor = bot.color;
    ctx.shadowBlur = 15;
    // Body
    ctx.fillStyle = bot.color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Inner circle
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // HP bar
    const barW = 36 * scaleX, barH = 4 * scaleX;
    const barX = x - barW/2, barY = y - r - 8 * scaleX;
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = bot.hp > 50 ? '#69f0ae' : bot.hp > 25 ? '#ffd54f' : '#ff5252';
    ctx.fillRect(barX, barY, barW * (bot.hp / bot.maxHp), barH);
    // Name
    ctx.fillStyle = '#e0e6f0';
    ctx.font = `${12 * scaleX}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(bot.name, x, barY - 6 * scaleX);
  }
  // Phase indicator
  ctx.fillStyle = '#8899bb';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const phase = duel.state === 'sealed' ? '🤫 Sealed Bids' :
                duel.state === 'fighting' ? '⚔️ Fighting!' :
                '🏁 Done';
  ctx.fillText(phase, 12, 24);
  ctx.fillText(`Time: ${duel.time.toFixed(1)}s`, 12, 42);
}

function drawResult(ctx, w, h, duel, state) {
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4fc3f7';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (duel.winner) {
    ctx.fillText(`🏆 ${duel.winner.name} Wins!`, w/2, h/2 - 30);
    ctx.fillStyle = '#8899bb';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Seed: ${duel.seed} · Time: ${duel.time.toFixed(1)}s`, w/2, h/2 + 20);
  } else {
    ctx.fillText('💀 No Survivors', w/2, h/2 - 10);
  }
  ctx.fillStyle = '#4fc3f7';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click or press Space to continue', w/2, h/2 + 60);
}

function drawReplay(ctx, w, h, replay, state) {
  if (!replay || replay.history.length === 0) {
    ctx.fillStyle = '#0a0e17';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8899bb';
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No duels to replay yet', w/2, h/2);
    return;
  }
  const frame = replay.history[replay.frameIndex] || replay.history[0];
  const scaleX = w / replay.arenaW;
  const scaleY = h / replay.arenaH;
  // Background
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, w, h);
  // Bots
  for (const bot of frame.bots) {
    if (bot.hp <= 0) continue;
    const x = bot.x * scaleX, y = bot.y * scaleY, r = 18 * scaleX;
    ctx.fillStyle = bot.id === 'berserker' ? '#ff5252' :
                    bot.id === 'sentinel' ? '#448aff' :
                    bot.id === 'flanker' ? '#69f0ae' : '#ffd54f';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0e6f0';
    ctx.font = `${11 * scaleX}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(bot.id, x, y - r - 6 * scaleX);
  }
  // Projectiles
  for (const p of frame.projectiles) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x * scaleX, p.y * scaleY, 4 * scaleX, 0, Math.PI * 2);
    ctx.fill();
  }
  // Info
  ctx.fillStyle = '#8899bb';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Replay · Frame ${replay.frameIndex + 1}/${replay.history.length}`, 12, 20);
}

function drawLeaderboard(ctx, w, h, lb, state) {
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4fc3f7';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏆 Leaderboard', w/2, 50);
  ctx.fillStyle = '#8899bb';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const startY = 90;
  for (let i = 0; i < Math.min(lb.length, 10); i++) {
    const entry = lb[i];
    const y = startY + i * 28;
    ctx.fillStyle = i === 0 ? '#ffd54f' : i === 1 ? '#c0c0c0' : i === 2 ? '#cd7f32' : '#8899bb';
    ctx.font = i === 0 ? 'bold 16px system-ui, sans-serif' : '14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`#${i + 1}`, 60, y);
    ctx.fillStyle = '#e0e6f0';
    ctx.textAlign = 'left';
    ctx.fillText(`${entry.name}`, 80, y);
    ctx.fillStyle = '#4fc3f7';
    ctx.fillText(`${entry.wins} wins`, 280, y);
  }
}

function drawDevPage(ctx, w, h, info, state) {
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4fc3f7';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Developer Page', w/2, 40);
  ctx.fillStyle = '#8899bb';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    `BotArena: Replayable Duel Arena`,
    `Built for make.fun competition`,
    `Version: ${info.version || '1.0.0'}`,
    ``,
    `Bots:`,
    `  • Berserker — aggressive rushdown`,
    `  • Sentinel — center holds, precise shots`,
    `  • Flanker — orbiting, opportunistic`,
    `  • Sniper — corner kiting, long-range`,
    ``,
    `Mechanics:`,
    `  • Sealed-bid turn resolution`,
    `  • Projectile combat`,
    `  • Replay system`,
    `  • Leaderboard tracking`,
    ``,
    `Tech: Node 22 · TypeScript · Canvas 2D`,
    `No external dependencies`,
    `MIT License`
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 40, 70 + i * 20);
  }
}

function drawVersionCompare(ctx, w, h, info, state) {
  ctx.fillStyle = '#0a0e17';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#4fc3f7';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Version Comparison', w/2, 40);
  ctx.fillStyle = '#8899bb';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    `Current Version: ${info.version || '1.0.0'}`,
    `Comparing: v1.0.0 (initial) vs current`,
    ``,
    `Changes in this version:`,
    `  • 4 built-in bot personalities`,
    `  • Sealed-bid duel resolution`,
    `  • Projectile combat system`,
    `  • Arena with particle effects`,
    `  • Replay system with frame capture`,
    `  • Leaderboard persistence`,
    `  • Developer information page`,
    ``,
    `Arena: 800×600 · Bots: 4 · HP: 100`,
    `Projectile speed: 300 u/s`,
    `Fire cooldown: 0.8s`
  ];
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 40, 70 + i * 20);
  }
}
