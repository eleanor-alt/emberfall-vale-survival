// Emberfall Vale — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside it into the
// output directory and writes /output/dossier.json with the make.fun
// dossier library, so the sealed scorer can read the entry.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function copyEntryTree() {
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(gameSrc) || !lstatSync(gameSrc).isDirectory()) {
    fail('game/ is missing: the entry hands in a static game/ directory.');
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(gameSrc, join(outputDir, 'game'), { recursive: true });
  if (!existsSync(shotsSrc) || !lstatSync(shotsSrc).isDirectory()) {
    fail('screenshots/ is missing: the entry hands in 3 or 4 screenshots.');
  }
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(shotsSrc, join(outputDir, 'screenshots'), { recursive: true });
}

function shotSummary(): string {
  const dir = join(outputDir, 'screenshots');
  const names = readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  return `${names.length} screenshot(s): ${names.join(', ')}`;
}

copyEntryTree();
try {
  const dossier = buildDossier(outputDir, DOSSIER_LIMITS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    fail(`no dossier.json written — the dossier library refused the entry: ${err.message}`);
  }
  throw err;
}

console.log(`main.ts: wrote ${outputDir}/dossier.json (${shotSummary()})`);
