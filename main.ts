// Gobble Run — the entry hand-in program.
//
// What it does, in order:
//   1. copies game/ and screenshots/ out of this repository into the
//      output directory, and
//   2. writes /output/dossier.json, built from the copied tree by
//      buildDossier from vendor/makefun-game.ts — the same dossier the
//      gate rebuilds on its side and compares byte for byte.
//
// The grader runs this file twice in a fresh container: the repository is
// mounted read-only where this file lives, and the output directory is
// writable. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output,
// so `MAKEFUN_OUTPUT_DIR=out node main.ts` hands the entry in locally.
//
// Standard library only; Node 22 runs this file as-is, no build step.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

/** The caps the bounty hands buildDossier (its gate.json values). */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;

/** The two trees the hand-in carries over, relative to the repository root. */
const HANDED_IN = ['game', 'screenshots'] as const;

/** Where this file lives — the repository root, whatever the working directory is. */
const repoRoot = dirname(fileURLToPath(import.meta.url));

/** The output directory: /output in the grader, MAKEFUN_OUTPUT_DIR elsewhere. */
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy one top-level tree of the repository into the output directory. */
function carryOver(name: (typeof HANDED_IN)[number]): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

/**
 * Hand the entry in: stage both trees, then build the dossier from the
 * staged copy (never from the repository itself, so the dossier always
 * describes exactly what /output holds). Copying and buildDossier are
 * both deterministic, so the grader's two runs write identical bytes.
 */
function handIn(): number {
  mkdirSync(outputDir, { recursive: true });
  for (const name of HANDED_IN) carryOver(name);

  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  return dossier.length;
}

const dossierBytes = handIn();

console.log(`handed in ${HANDED_IN.join(' and ')} to ${outputDir} (dossier.json: ${dossierBytes} bytes)`);
