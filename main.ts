// BotArena entry point (Node 22, standard library only)
// Copies game/ and screenshots/ to /output and writes dossier.json
// Run: node main.ts  (or MAKEFUN_OUTPUT_DIR=out node main.ts locally)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });

// Copy game/ directory
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// Copy screenshots/ if present
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Dossier caps
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('BotArena entry written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // Print refusal report
  const found: string[] = [];
  const dir = out;
  const root = 'game';

  // Check game/ exists
  const gameDir = join(dir, root);
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing');
  } else {
    const files = readdirSyncRecursive(gameDir, root);
    const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
    if (files.length > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${files.length} files (max ${caps.game_max_files})`);
    }
    if (totalBytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/ is ${totalBytes} bytes (max ${caps.game_max_bytes})`);
    }
    // Check index.html
    const idx = files.find(f => f.path === 'index.html');
    if (!idx) found.push('dossier: game/index.html is missing');
    else if (idx.bytes > 1048576) found.push(`dossier cap: game/index.html is ${idx.bytes} bytes (max 1 MiB)`);
  }

  // Checkscreenshots
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter(n => !n.startsWith('.'));
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
  }

  if (found.length > 0) {
    console.error('BotArena: dossier.json not written:', found.join('; '));
    process.exitCode = 1;
  } else {
    console.error('BotArena: dossier.json not written:', err.message);
    process.exitCode = 1;
  }
}

function readdirSyncRecursive(dir, base) {
  const results = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const path = rel === '' ? dir : join(dir, rel);
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const fullPath = rel === '' ? e.name : `${rel}/${e.name}`;
      const fullRel = fullPath;
      if (e.isDirectory()) {
        stack.push(fullPath);
      } else {
        results.push({ path: fullRel, bytes: lstatSync(join(path, e.name)).size });
      }
    }
  }
  return results;
}

function readdirSync(path) {
  return [...readdirSyncModule(path)];
}

import { readdirSync as _readdirSync } from 'node:fs';
function readdirSyncModule(path) {
  return _readdirSync(path);
}
