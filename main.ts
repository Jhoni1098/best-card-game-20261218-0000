// Bonsai Barons (make.fun best-card-game-20261218-0000).
//
// Design notes: the brief wants a complete original card game readable from
// screenshots alone - title, both hands, readable values/suits/costs, a life
// total, win and loss screens. I picked a pruning-league duel over another
// lane battler skin: three groves, Sap as the spendable resource, four suits
// with distinct jobs (Sun power/Glory, Rain heal/draw, Wind tempo/tricks,
// Stone shield/roots), combo bonuses for chains, ladders and harmony, a
// prune-for-sap decision every round, five named rivals with forecasts, and
// a graft draft between matches so the deck grows as the league hardens.
// The bonsai in each grove literally grows with that grove's canopy, so the
// table state reads at a glance in a screenshot.
//
// The game is static files under game/ (canvas, WebAudio synth, no network,
// no library). This program copies game/ and screenshots/ to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with the
// vendored make.fun library, exactly as the kit requires.
// Serve locally: node serve.ts  ->  http://localhost:8080
//
// Revision after staging the screenshots: the first cover frame had a sparse
// table and a spent hand, so shots.js now searches nearby seeds for a real
// contested position (both sides planted, Sap left, a card selected), and
// the balance pass gave the player opening Sap and a bark shield because
// the rival answers after seeing your plantings. Screenshot order is cover
// (mid-match table), title, victory draft, defeat.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: at most 4 screenshots of 256 KiB, at most 993
// entries and 48 MiB under game/, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Bonsai Barons: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error('Fix the named file, then run again locally with MAKEFUN_OUTPUT_DIR=out node main.ts');
  process.exitCode = 1;
}
