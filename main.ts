// Lantern Lane — spot the difference (Node 22, standard library only).
//
// The game itself is the static site under game/: two hand-drawn Canvas
// pictures side by side, the right one hiding a few changes, played with
// mouse and keyboard and loading nothing over the network. This program
// hands the entry in: it copies game/ and screenshots/ from beside this
// file into the output directory (/output in the grader, or
// MAKEFUN_OUTPUT_DIR outside it) and writes dossier.json there with the
// vendored make.fun library, which summarises the entry for the judge.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Hand it in locally:  MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored from the kit starter so a local run refuses
// exactly what the grader would refuse: at most 4 screenshots of 256 KiB
// each, at most 993 entries and 48 MiB under game/, paths under 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Preflight: fail loudly here, with the path at fault, rather than handing
// the grader an entry its scorer would mark invalid.
const problems: string[] = [];
if (!existsSync(join(here, 'game', 'index.html'))) {
  problems.push('game/index.html is missing');
}
const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
if (shots.length > caps.screenshots!.max) {
  problems.push(`screenshots/ holds ${shots.length} files (max ${caps.screenshots!.max})`);
}
for (const name of shots) {
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > caps.screenshots!.max_bytes) {
    problems.push(`screenshots/${name} is ${bytes} bytes (max ${caps.screenshots!.max_bytes})`);
  }
}
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Lantern Lane handed in to ${out} (dossier.json: ${Buffer.byteLength(dossier)} bytes, ${shots.length} screenshots)`);
