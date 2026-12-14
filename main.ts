// SLUICEWARD — Hydraulic Lock-Gate Turn-Based Tactics entry bundler for make.fun (Node 22 stdlib).
// Copies static offline game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR)
// and generates a deterministic makefun/dossier/v1 JSON with vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageSluiceward(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUTPUT_DIR, 'game'), { recursive: true });

  const shotsSrc = join(ROOT, 'screenshots');
  const shotsDst = join(OUTPUT_DIR, 'screenshots');
  mkdirSync(shotsDst, { recursive: true });
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDst, { recursive: true });
  }

  try {
    const bytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), bytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`SLUICEWARD dossier refusal (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageSluiceward();
