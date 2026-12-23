#!/usr/bin/env node
// Rebuild 05-provenance/THIRD-PARTY.csv from the committed npm lockfile and installed metadata.
// Deterministic, offline, no secrets. Usage: node tools/generate-provenance.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ref = path.join(root, '03-reference');
const lock = JSON.parse(fs.readFileSync(path.join(ref, 'package-lock.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(ref, 'package.json'), 'utf8'));
const declared = new Set([...Object.keys(manifest.dependencies || {}), ...Object.keys(manifest.devDependencies || {})]);
const esc = (v) => '"' + String(v == null ? '' : v).replaceAll('"', '""') + '"';
const rows = [['package','version','license','declaration','source_note']];
for (const [key, meta] of Object.entries(lock.packages)) {
  if (!key) continue;
  const name = key.slice(key.lastIndexOf('node_modules/') + 'node_modules/'.length);
  const installed = path.join(ref, key, 'package.json').replaceAll('/', path.sep);
  let installedLicense = null;
  if (fs.existsSync(installed)) { try { installedLicense = JSON.parse(fs.readFileSync(installed, 'utf8')).license || null; } catch {} }
  const license = installedLicense || meta.license || 'UNKNOWN';
  rows.push([name, meta.version || '', license, declared.has(name) ? 'declared-direct' : 'transitive', installedLicense ? 'installed-package-metadata; lockfile' : 'lockfile-only (other platform or optional)']);
}
const csv = rows.map(r => r.map(esc).join(',')).join('\n') + '\n';
const outDir = path.join(root, '05-provenance');
fs.writeFileSync(path.join(outDir, 'THIRD-PARTY.csv'), csv, 'utf8');
const byLicense = {}; for (const r of rows.slice(1)) byLicense[r[2]] = (byLicense[r[2]] || 0) + 1;
console.log(JSON.stringify({ packages: rows.length - 1, byLicense, declared: [...declared].length }, null, 2));
