// main.ts — hands Moonlit Tide in: copies game/ and screenshots/ from this
// repository to the output directory and writes dossier.json there with the
// kit's buildDossier. Deterministic (sorted walk, fixed modes), safe to run
// as an unprivileged user with a read-only repository and any cwd: it only
// ever writes inside the output directory, and never removes or chmods the
// output directory itself — only the entries within it.

import {
  chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync,
  rmSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function clearEntries(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true, mode: 0o755 });
  chmodSync(dst, 0o755);
  const names = readdirSync(src).sort();
  for (const name of names) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) {
      copyTree(from, to);
    } else {
      copyFileSync(from, to);
      chmodSync(to, 0o644);
    }
  }
}

mkdirSync(outDir, { recursive: true, mode: 0o755 });
clearEntries(outDir);

for (const part of ['game', 'screenshots']) {
  const src = join(repoDir, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ in repository`);
  copyTree(src, join(outDir, part));
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
chmodSync(join(outDir, 'dossier.json'), 0o644);

console.log(`Moonlit Tide handed in: game + screenshots + dossier.json (${dossier.length} bytes) -> ${outDir}`);
