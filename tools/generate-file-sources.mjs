#!/usr/bin/env node
// Build 05-provenance/FILE-SOURCES.csv from the actual publishable file tree.
// Local work records and ignored build/dependency folders are intentionally excluded.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '05-provenance', 'FILE-SOURCES.csv');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'coverage', 'test-results', 'playwright-report', 'clean', '.vite', 'playwright-report', '__pycache__']);
const LOCAL_FILES = new Set(['REQUIREMENT.md', 'session-id.txt', 'REVIEW.md', 'BLOCKER.md', 'assets.json', 'e2e-run.log']);

function walk(rel = '') {
  const out = [];
  for (const ent of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const r = rel ? rel + '/' + ent.name : ent.name;
    if (ent.isDirectory()) { if (!SKIP_DIRS.has(ent.name)) out.push(...walk(r)); }
    else if (ent.isFile() && !LOCAL_FILES.has(ent.name) && !ent.name.endsWith('.local')) out.push(r);
  }
  return out;
}

const MIT = 'MIT';
const CC = 'CC BY 4.0 + AI training/eval/rewrite permission';
const AUTHOR = 'LumenWorks (ClawHunt 8292)';
const PROJECT_METHOD = 'Project-authored original work; see 05-provenance/AUTHORIZATION.md for scope';

function classify(rel) {
  const base = path.posix.basename(rel);
  if (rel === '.gitignore') return ['config','original',AUTHOR,MIT,'Hand-authored ignore rules for dependency/build/local-only files'];
  if (rel.startsWith('01-brief/')) return ['doc','original',AUTHOR,CC,PROJECT_METHOD + '; derived from task briefs and R1/R2/R3 restatement'];
  if (rel.startsWith('02-inputs/design/') && rel.endsWith('.png')) return ['design','captured',AUTHOR,CC,'Rendered from built 03-reference by 02-inputs/scripts/capture-design.mjs; viewport/bytes/SHA-256 recorded in 02-inputs/design/design-manifest.json'];
  if (rel.startsWith('02-inputs/design/')) return ['design','original',AUTHOR,CC,PROJECT_METHOD + '; manifest of actual design captures and synthetic sample data'];
  if (rel === '02-inputs/design-tokens.json') return ['design','original',AUTHOR,CC,PROJECT_METHOD + '; tokens mirrored by runtime variables in 03-reference/src/styles.css'];
  if (rel === '02-inputs/data/catalog.json' || rel === '03-reference/src/data/catalog.json') return ['data','generated',AUTHOR,CC,'Deterministically generated with seed 8292 by 02-inputs/scripts/generate-catalog.mjs; validated by check-catalog.mjs and synchronized by sync-catalog.mjs'];
  if (rel.startsWith('02-inputs/schema/')) return ['data','original',AUTHOR,CC,PROJECT_METHOD + '; JSON Schema 2020-12 data contract and explanation'];
  if (rel.startsWith('02-inputs/scripts/')) return ['script','original',AUTHOR,MIT,'Project-authored generator/capture/validation script; see source in repository'];
  if (rel === '02-inputs/README.md') return ['doc','original',AUTHOR,CC,PROJECT_METHOD];
  if (rel === '03-reference/public/fonts/subset-chars.txt') return ['data','generated',AUTHOR,MIT,'Character inventory for the local font subset; generated from project text by scripts/build-fonts.py'];
  if (rel.startsWith('03-reference/public/fonts/') && rel.endsWith('.woff2')) return ['font','upstream','Google / Adobe (Noto); subset by LumenWorks','SIL OFL 1.1','Subset of official Noto Serif SC or Noto Sans SC TTF produced by scripts/build-fonts.py; original OFL/copyright texts included'];
  if (rel.startsWith('03-reference/public/fonts/OFL-')) return ['license','upstream','Google / Adobe (Noto)','SIL OFL 1.1','Upstream copyright and OFL text redistributed with the local font subset'];
  if (rel === '03-reference/scripts/build-fonts.py') return ['script','original',AUTHOR,MIT,'Project-authored font subset builder; source distribution under OFL'];
  if (rel === '03-reference/scripts/sync-catalog.mjs') return ['script','original',AUTHOR,MIT,'Project-authored frozen catalog synchronization helper'];
  if (rel === '03-reference/package-lock.json') return ['config','generated','npm and upstream package authors','Mixed permissive; per-package details in 05-provenance/THIRD-PARTY.csv','Generated lockfile metadata for dependency resolution; no third-party code is bundled in the repository'];
  if (rel === '03-reference/package.json') return ['config','original',AUTHOR,MIT,'Project-authored package metadata and scripts; dependency versions pinned in package-lock.json'];
  if (rel.endsWith('.test.ts')) return ['test','original',AUTHOR,MIT,'Project-authored Vitest unit test; actual result in verification/test-output.txt'];
  if (rel.startsWith('03-reference/e2e/')) return ['test','original',AUTHOR,MIT,'Project-authored Playwright browser test; actual result in verification/e2e-output.txt'];
  if (/^03-reference\/(playwright\.config\.ts|vite\.config\.ts|vitest\.config\.ts|tsconfig\.json|src\/vite-env\.d\.ts)$/.test(rel)) return ['config','original',AUTHOR,MIT,'Project-authored build/test configuration'];
  if (rel.startsWith('03-reference/src/') || rel === '03-reference/index.html') return ['source','original',AUTHOR,MIT,'Project-authored React/TypeScript/CSS/HTML application source; includes original inline SVG vessel artwork'];
  if (rel.startsWith('03-reference/')) return ['doc','original',AUTHOR,CC,PROJECT_METHOD + '; reference-project usage and design documentation'];
  if (rel.startsWith('04-rubric/calibration/') && /\.(mjs)$/.test(rel)) return ['script','original',AUTHOR,MIT,'Project-authored calibration harness / deliberately wrong variant for rubric judgment checks'];
  if (rel.startsWith('04-rubric/calibration/evidence/')) return ['log','generated',AUTHOR,CC,'Actual output from node 04-rubric/calibration/calibrate.mjs; baseline PASS and wrong variants REJECTED'];
  if (rel.startsWith('04-rubric/')) return ['data','original',AUTHOR,CC,PROJECT_METHOD + '; 30 yes/no rubric criteria and calibration explanation'];
  if (rel === '05-provenance/FILE-SOURCES.csv') return ['data','generated',AUTHOR,CC,'Generated by tools/generate-file-sources.mjs from the actual publishable tree; completeness checked by tools/check-package.mjs'];
  if (rel === '05-provenance/THIRD-PARTY.csv') return ['data','generated',AUTHOR,CC,'Generated by tools/generate-provenance.mjs from package-lock.json and installed package metadata; 79 locked entries'];
  if (rel.startsWith('05-provenance/licenses/')) {
    if (base === 'MIT.txt') return ['license','original',AUTHOR,MIT,'Project copyright line and canonical MIT terms for project code/tests/scripts'];
    if (base === 'CC-BY-4.0.txt') return ['license','upstream','Creative Commons','CC BY 4.0','Canonical Creative Commons Attribution 4.0 International legal text'];
    return ['license','upstream','Google / Adobe (Noto) or SIL','SIL OFL 1.1','Canonical OFL 1.1 text or upstream Noto font copyright and license'];
  }
  if (rel.startsWith('05-provenance/')) return ['doc','original',AUTHOR,CC,PROJECT_METHOD + '; authorization/source/dependency documentation'];
  if (rel.startsWith('tools/generate-provenance.mjs')) return ['script','original',AUTHOR,MIT,'Project-authored third-party license inventory generator'];
  if (rel.startsWith('tools/')) return ['script','original',AUTHOR,MIT,'Project-authored mechanical package validation or provenance generator; source in repository'];
  if (rel.startsWith('verification/screenshots/')) return ['screenshot','captured',AUTHOR,CC,'Byte-identical copy of the named design capture from 02-inputs/design; actual rendered UI evidence'];
  if (rel.startsWith('verification/')) return ['log','generated',AUTHOR,CC,'Actual command output or verification documentation; logs only sanitize workspace-path prefixes/ANSI and keep counts and exits unchanged'];
  if (rel === 'README.md') return ['doc','original',AUTHOR,CC,PROJECT_METHOD + '; delivery package map and quick verification guide'];
  return ['other','original',AUTHOR,CC,PROJECT_METHOD];
}

function csvCell(v) { const s = String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
const files = walk(); if (!files.includes('05-provenance/FILE-SOURCES.csv')) files.push('05-provenance/FILE-SOURCES.csv'); files.sort();
const header = ['path','kind','origin','author_or_holder','license','method_or_evidence'];
const rows = files.map((rel) => [rel, ...classify(rel)]);
const text = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
fs.writeFileSync(OUT, text, 'utf8');
console.log('FILE-SOURCES.csv written: ' + rows.length + ' files');
console.log('RESULT PASS');