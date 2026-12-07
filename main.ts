// main.ts — THE LAST TEN's hand-in: copy game/ + screenshots/ to /output and write dossier.json.
// Node 22, standard library only. The grader runs this as uid 65534 on a read-only
// filesystem with /output as a mount, so it never removes the output directory:
// it only creates it (recursive mkdir), copies files into it and writes the dossier.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
console.log('wrote', join(out, 'dossier.json'));
