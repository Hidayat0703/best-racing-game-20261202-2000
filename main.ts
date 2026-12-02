// Ashfall Circuit's entrypoint hands off only its static game and real browser captures, then
// rebuilds the deterministic judge dossier from those exact output bytes.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const rootPath = resolve(root), outputPath = resolve(output);
if (outputPath === rootPath || rootPath.startsWith(outputPath + sep)) {
  throw new Error('MAKEFUN_OUTPUT_DIR cannot replace the source entry or one of its parents.');
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });
for (const name of ['game', 'screenshots']) rmSync(join(output, name), { recursive: true, force: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
