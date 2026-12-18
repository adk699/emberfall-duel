// Emberfall Duel — make.fun "best card game" entry (Node 22, standard library only).
//
// What this program does: copies the static game in game/ and the screenshots in screenshots/ from beside this
// file into the output directory (MAKEFUN_OUTPUT_DIR when set, /output otherwise), then writes dossier.json with
// buildDossier from the vendored make.fun library. Two runs over the same repository write the same bytes.
//
// Local check:  $env:MAKEFUN_OUTPUT_DIR="out"; node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, taken from the kit starter (reference/gate.json): the text cap shapes dossier.json, and the
// rest refuse here exactly what the gate would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/**
 * Check each deliverable before copying anything: game/ and screenshots/ must exist as directories,
 * game/index.html must be a regular file (it is the page a browser opens), and screenshots/ must hold
 * at least one image. Reports every problem and returns false when any check fails; the caller then
 * exits 1 without writing a partial dossier.
 */
function checkDeliverables(): boolean {
  let ok = true;
  for (const name of ['game', 'screenshots']) {
    const dir = join(repoRoot, name);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      console.error(`main.ts: ${name}/ is missing from the repository`);
      ok = false;
    }
  }
  if (ok) {
    const index = join(repoRoot, 'game', 'index.html');
    if (!existsSync(index) || !statSync(index).isFile()) {
      console.error('main.ts: game/index.html is missing or not a regular file');
      ok = false;
    }
    const shots = readdirSync(join(repoRoot, 'screenshots'), { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'));
    if (shots.length === 0) {
      console.error('main.ts: screenshots/ holds no image');
      ok = false;
    }
  }
  return ok;
}

if (!checkDeliverables()) {
  process.exitCode = 1;
} else {
  mkdirSync(outputDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
  }
  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    console.log(`main.ts: wrote ${join(outputDir, 'dossier.json')} (${dossier.byteLength} bytes)`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
