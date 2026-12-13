// Emberfin Cove entry point. Running this file assembles the deliverable:
// it copies the playable game and its screenshots into the output folder
// (MAKEFUN_OUTPUT_DIR, defaulting to /output) and writes dossier.json
// describing the bundle, using the vendored make.fun dossier builder.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(here, folder), join(outputDir, folder), { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`Emberfin Cove assembled in ${outputDir} (dossier.json: ${dossier.length} bytes)`);
