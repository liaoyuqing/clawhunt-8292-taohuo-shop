#!/usr/bin/env node
// Mechanical self-check for the Taohuo Atelier delivery package. No network, no writes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'coverage', 'test-results', 'playwright-report', 'clean', '.vite', '__pycache__']);
const LOCAL_FILES = new Set(['REQUIREMENT.md', 'session-id.txt', 'REVIEW.md', 'BLOCKER.md', 'assets.json', 'e2e-run.log']);
const failures = []; let passed = 0;
function check(name, condition, detail = '') {
  if (condition) { passed++; console.log('PASS  ' + name + (detail ? ' | ' + detail : '')); }
  else { failures.push(name); console.log('FAIL  ' + name + (detail ? ' | ' + detail : '')); }
}
function exists(rel) { return fs.existsSync(path.join(ROOT, rel)); }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function bytes(rel) { return fs.readFileSync(path.join(ROOT, rel)); }
function json(rel) { return JSON.parse(read(rel)); }
function sha256(rel) { return crypto.createHash('sha256').update(bytes(rel)).digest('hex'); }
function walk(rel = '') {
  const out = [];
  for (const ent of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const r = rel ? rel + '/' + ent.name : ent.name;
    if (ent.isDirectory()) { if (!SKIP_DIRS.has(ent.name)) out.push(...walk(r)); }
    else if (ent.isFile() && !LOCAL_FILES.has(ent.name) && !ent.name.endsWith('.local')) out.push(r);
  }
  return out;
}
function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(field); field = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
    else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); if (row.some((x) => x !== '')) rows.push(row); }
  return rows;
}

console.log('Taohuo Atelier delivery self-check');
console.log('root: <workspace>');
console.log('runtime: Node ' + process.version);

// 1. Structure and package boundary
const requiredFiles = [
  'README.md', '.gitignore', 'tools/check-package.mjs', 'tools/generate-file-sources.mjs', 'tools/generate-provenance.mjs',
  '01-brief/README.md', '01-brief/r1-original.md', '01-brief/r2-original.md', '01-brief/r3-original.md', '01-brief/conflict-resolution.md', '01-brief/merged-spec.md', '01-brief/glossary.md',
  '02-inputs/README.md', '02-inputs/design-tokens.json', '02-inputs/data/catalog.json', '02-inputs/schema/catalog.schema.json', '02-inputs/schema/README.md', '02-inputs/scripts/generate-catalog.mjs', '02-inputs/scripts/check-catalog.mjs', '02-inputs/scripts/capture-design.mjs',
  '03-reference/README.md', '03-reference/package.json', '03-reference/package-lock.json', '03-reference/index.html', '03-reference/vite.config.ts', '03-reference/vitest.config.ts', '03-reference/playwright.config.ts', '03-reference/tsconfig.json',
  '03-reference/src/App.tsx', '03-reference/src/main.tsx', '03-reference/src/styles.css', '03-reference/src/data/catalog.json',
  '03-reference/src/lib/types.ts', '03-reference/src/lib/catalogView.ts', '03-reference/src/lib/pricing.ts', '03-reference/src/lib/cart.ts', '03-reference/src/lib/checkout.ts', '03-reference/src/lib/shop.ts', '03-reference/src/lib/storage.ts', '03-reference/src/lib/ids.ts', '03-reference/src/lib/format.ts',
  '03-reference/src/lib/pricing.test.ts', '03-reference/src/lib/catalogView.test.ts', '03-reference/src/lib/cart.test.ts', '03-reference/src/lib/checkout.test.ts', '03-reference/src/lib/ids-format.test.ts', '03-reference/src/lib/shop.test.ts',
  '03-reference/e2e/helpers.ts', '03-reference/e2e/catalog.spec.ts', '03-reference/e2e/cart-pricing.spec.ts', '03-reference/e2e/checkout-order.spec.ts',
  '03-reference/public/fonts/taohuo-serif-sc.woff2', '03-reference/public/fonts/taohuo-sans-sc.woff2', '03-reference/public/fonts/OFL-NotoSerifSC.txt', '03-reference/public/fonts/OFL-NotoSansSC.txt', '03-reference/scripts/build-fonts.py', '03-reference/scripts/sync-catalog.mjs',
  '04-rubric/README.md', '04-rubric/rubric.json', '04-rubric/rubric.md', '04-rubric/calibration/README.md', '04-rubric/calibration/calibrate.mjs', '04-rubric/calibration/wrong-variants.mjs', '04-rubric/calibration/evidence/calibration-result.json', '04-rubric/calibration/evidence/calibration.log',
  '05-provenance/README.md', '05-provenance/AUTHORIZATION.md', '05-provenance/FILE-SOURCES.csv', '05-provenance/THIRD-PARTY.csv', '05-provenance/DEPENDENCIES.md', '05-provenance/licenses/MIT.txt', '05-provenance/licenses/CC-BY-4.0.txt', '05-provenance/licenses/OFL-1.1.txt', '05-provenance/licenses/NotoSansSC-OFL.txt', '05-provenance/licenses/NotoSerifSC-OFL.txt',
  'verification/README.md', 'verification/catalog-check-output.txt', 'verification/test-output.txt', 'verification/build-output.txt', 'verification/e2e-output.txt', 'verification/check-package-output.txt',
  'verification/screenshots/01-catalog-desktop-1440x900.png', 'verification/screenshots/02-product-desktop-1440x900.png', 'verification/screenshots/03-cart-desktop-1440x900.png', 'verification/screenshots/04-checkout-desktop-1440x900.png', 'verification/screenshots/05-catalog-mobile-390x844.png', 'verification/screenshots/06-product-mobile-390x844.png',
];
const missing = requiredFiles.filter((f) => !exists(f));
check('required delivery structure exists', missing.length === 0, missing.length ? 'missing ' + missing.join(', ') : requiredFiles.length + ' required paths');
const files = walk().sort();
const fileSet = new Set(files);
const boundaryBad = files.filter((f) => /(^|\/)(node_modules|dist|coverage|test-results|playwright-report|clean|\.git)(\/|$)/.test(f) || LOCAL_FILES.has(path.posix.basename(f)) || f.endsWith('.local'));
check('publishable candidate walk excludes local/build/dependency paths', boundaryBad.length === 0, boundaryBad.length ? boundaryBad.join(', ') : files.length + ' candidate files');
if (exists('.git')) {
  try {
    const tracked = execFileSync('git', ['-C', ROOT, '-c', 'core.quotepath=false', 'ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
    const trackedBad = tracked.filter((f) => /(^|\/)(node_modules|dist|coverage|test-results|playwright-report|clean|\.git)(\/|$)/.test(f) || LOCAL_FILES.has(path.posix.basename(f)) || f.endsWith('.local'));
    check('git index contains no dependency/build/local-only path', trackedBad.length === 0 && tracked.length > 0, trackedBad.length ? trackedBad.slice(0, 5).join(', ') : tracked.length + ' tracked files');
    const notTracked = files.filter((f) => !tracked.includes(f)); const notCandidate = tracked.filter((f) => !fileSet.has(f));
    check('tracked tree equals publishable candidate set', notTracked.length === 0 && notCandidate.length === 0, (notTracked.concat(notCandidate)).slice(0, 5).join(', '));
  } catch (e) { check('git index consistency', false, String(e.message || e)); }
}

// 2. Text hygiene: no machine paths or credentials in publishable files
const BS = String.fromCharCode(92);
const needles = [
  ['local workspace path', 'E:' + BS + 'AI' + BS + 'Clawhunt-4'], ['local workspace path', 'E:' + '/' + 'AI' + '/' + 'Clawhunt-4'],
  ['local delivery work path', 'delivery' + BS + 'work' + BS + '8292'], ['local delivery work path', 'delivery' + '/' + 'work' + '/' + '8292'],
  ['user profile path', 'C:' + BS + 'Users' + BS], ['user profile path', 'C:' + '/' + 'Users' + '/'], ['app data path', BS + 'AppData' + BS],
  ['server-side workspace', 'local-machine' + 'workspace'],
  ['credential token prefix', 'gh' + 'p_'], ['credential token prefix', 'gh' + 'o_'], ['credential token prefix', 'cp' + 'h_'], ['credential token prefix', 'github' + '_pat_'],
  ['private key block', '-----BEGIN ' + 'PRIVATE KEY-----'],
  ['loopback literal', [127, 0, 0, 1].join('.')], ['loopback literal', 'local' + 'host']
];
const binaryExt = /\.(png|woff2?|ttf|otf|ico|jpe?g|gif|webp|pdf|zip|gz|tgz|7z|mp4)$/i;
const contentHits = [];
for (const rel of files) { if (binaryExt.test(rel)) continue; const text = read(rel).toLowerCase(); for (const [label, needle] of needles) if (text.includes(needle.toLowerCase())) contentHits.push(rel + ' [' + label + ']'); }
check('publishable text contains no machine path, credential token or loopback literal', contentHits.length === 0, contentHits.slice(0, 8).join('; '));

// 3. Six actual PNG captures and manifest
let manifest = null; try { manifest = json('02-inputs/design/design-manifest.json'); } catch (e) { check('design manifest JSON', false, String(e.message || e)); }
const expectedShots = [
  ['01-catalog-desktop-1440x900.png', 1440, 900, 338914], ['02-product-desktop-1440x900.png', 1440, 900, 296312],
  ['03-cart-desktop-1440x900.png', 1440, 900, 143685], ['04-checkout-desktop-1440x900.png', 1440, 900, 150669],
  ['05-catalog-mobile-390x844.png', 390, 844, 181256], ['06-product-mobile-390x844.png', 390, 844, 139638],
];
check('design manifest lists exactly six captures', !!manifest && Array.isArray(manifest.shots) && manifest.shots.length === 6);
for (const [name, w, h, size] of expectedShots) {
  const rel = '02-inputs/design/' + name; let buf = Buffer.alloc(0); try { buf = bytes(rel); } catch (e) {}
  const pngSig = buf.length > 24 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a' && buf.toString('ascii', 12, 16) === 'IHDR';
  const actualW = pngSig ? buf.readUInt32BE(16) : null; const actualH = pngSig ? buf.readUInt32BE(20) : null;
  const digest = crypto.createHash('sha256').update(buf).digest('hex');
  const shot = manifest && manifest.shots ? manifest.shots.find((s) => s.file === name) : null;
  const copyRel = 'verification/screenshots/' + name; let copyDigest = null; try { copyDigest = sha256(copyRel); } catch (e) {}
  check('PNG design ' + name, pngSig && buf.length === size && actualW === w && actualH === h && !!shot && shot.bytes === size && shot.sha256 === digest && copyDigest === digest, actualW + 'x' + actualH + ' ' + buf.length + 'B sha256 ' + digest.slice(0, 16) + '…' + (copyDigest === digest ? ' copy=identical' : ' copy mismatch'));
}

// 4. Catalog data and R3 rules
let catalog = null, appCatalog = null; try { catalog = json('02-inputs/data/catalog.json'); appCatalog = json('03-reference/src/data/catalog.json'); } catch (e) { check('catalog JSON parse', false, String(e.message || e)); }
check('02-inputs and app catalog are the same data', !!catalog && !!appCatalog && JSON.stringify(catalog) === JSON.stringify(appCatalog), catalog ? sha256('02-inputs/data/catalog.json').slice(0, 16) + '…' : '');
if (catalog) {
  const c = catalog, glazes = c.glazeOrder || [], items = c.items || [];
  check('catalog dimensions: 12 forms × 4 glazes × 2 specs', items.length === 12 && glazes.length === 4 && items.every((i) => Array.isArray(i.specs) && i.specs.length === 2), items.length + ' × ' + glazes.length + ' × 2 = ' + (items.length * glazes.length * 2));
  const codes = new Set(), combos = new Set(); let stockZero = 0, stockLow = 0, stockPlenty = 0, inStock = 0, valid = true; const bad = []; const priceBySku = new Map();
  for (const item of items) {
    for (const sku of item.skus || []) {
      codes.add(sku.code); combos.add([item.code, sku.glazeCode, sku.specCode].join('|')); priceBySku.set(sku.code, sku.priceCents);
      const spec = item.specs.find((s) => s.code === sku.specCode);
      const good = typeof sku.code === 'string' && sku.code === ['TH', item.code, sku.glazeCode, sku.specCode].join('-') && sku.itemCode === item.code && glazes.includes(sku.glazeCode) && !!spec && sku.priceCents === spec.priceCents && Number.isInteger(sku.priceCents) && sku.priceCents > 0 && Number.isInteger(sku.stock) && sku.stock >= 0;
      if (!good) { valid = false; bad.push(sku.code || 'missing-code'); }
      if (sku.stock === 0) stockZero++; else if (sku.stock <= 2) stockLow++; else stockPlenty++;
      if (sku.stock > 0) inStock++;
    }
    if ((item.skus || []).length !== 8 || (item.skus || []).reduce((n, s) => n + s.stock, 0) !== item.totalStock) { valid = false; bad.push(item.code + ' aggregate'); }
  }
  check('96 unique SKU codes, all eight-combination blocks valid with integer-cent prices and non-negative integer stock', valid && codes.size === 96 && combos.size === 96, valid ? 'codes=' + codes.size + ' combos=' + combos.size : bad.slice(0, 6).join(', '));
  check('initial stock tri-state = zero 32 / low 9 / plenty 55; in stock 64', stockZero === 32 && stockLow === 9 && stockPlenty === 55 && inStock === 64, 'zero=' + stockZero + ' low=' + stockLow + ' plenty=' + stockPlenty + ' inStock=' + inStock);
  const r = c.rules || {}; const tiers = r.discountTiers || [];
  const tier = (min, off) => tiers.some((t) => t.minPieces === min && t.percentOff === off);
  check('R3 thresholds: tiers 5→15% / 3→10% / 0→0%; express ≥39900 cents else 1200; pickup 0; discounted-merchandise basis', tiers.length === 3 && tier(5, 15) && tier(3, 10) && tier(0, 0) && r.freeExpressThresholdCents === 39900 && r.expressFeeCents === 1200 && r.pickupFeeCents === 0 && r.shippingBasis === 'discountedMerchandiseCents' && r.phonePattern === '^1[3-9]\\d{9}$' && r.minorUnit === 'cent' && /half-up|integer/i.test(r.rounding || ''));
  const sorted = [...tiers].sort((a, b) => b.minPieces - a.minPieces);
  const scenarioBad = []; let scenarioCount = 0;
  for (const sc of c.goldenScenarios || []) {
    scenarioCount++; let pieces = 0, subtotal = 0, priced = true; for (const l of sc.lines || []) { if (!priceBySku.has(l.sku) || !Number.isInteger(l.qty) || l.qty <= 0) priced = false; pieces += l.qty; subtotal += (priceBySku.get(l.sku) || 0) * l.qty; }
    const t = sorted.find((x) => pieces >= x.minPieces) || { percentOff: 0 }; const keep = 100 - t.percentOff; const discounted = Math.floor((subtotal * keep + 50) / 100); const discount = subtotal - discounted; const exp = sc.expected || {};
    const expressShip = discounted >= r.freeExpressThresholdCents ? 0 : r.expressFeeCents; const pickupShip = 0;
    const ok = priced && exp.pieces === pieces && exp.subtotalCents === subtotal && exp.percentOff === t.percentOff && exp.discountCents === discount && exp.discountedMerchandiseCents === discounted && exp.expressShippingCents === expressShip && exp.expressTotalCents === discounted + expressShip && exp.pickupShippingCents === pickupShip && exp.pickupTotalCents === discounted;
    if (!ok) scenarioBad.push(sc.id);
  }
  const four = (c.goldenScenarios || []).find((s) => s.id === 'four-items-express'); const five = (c.goldenScenarios || []).find((s) => s.id === 'five-items-express');
  check('golden scenarios independently recomputed: at least five, half-up, threshold judged after discount', scenarioCount >= 5 && scenarioBad.length === 0 && !!four && four.expected.discountedMerchandiseCents === 39375 && four.expected.expressShippingCents === 1200 && !!five && five.expected.discountCents === 8212 && five.expected.discountedMerchandiseCents === 46538 && five.expected.expressShippingCents === 0, scenarioCount + ' scenarios' + (scenarioBad.length ? '; bad ' + scenarioBad.join(', ') : ''));
}

// 5. Design tokens ↔ runtime CSS ↔ self-hosted fonts
let tokens = null, css = ''; try { tokens = json('02-inputs/design-tokens.json'); css = read('03-reference/src/styles.css'); } catch (e) { check('tokens/CSS readable', false, String(e.message || e)); }
if (tokens) {
  const lower = css.toLowerCase(); const colors = [tokens.color.paper.base, tokens.color.paper.soft, tokens.color.ink.base, tokens.color.moss.base, tokens.color.moss.deep, tokens.color.ember.base, tokens.color.ember.deep, tokens.color.glaze.snow, tokens.color.glaze.moss, tokens.color.glaze.ochre, tokens.color.glaze.indigo];
  check('design-token core colors are mirrored by runtime CSS variables', colors.every((hex) => typeof hex === 'string' && lower.includes(hex.toLowerCase())), colors.length + ' core colors');
  check('runtime loads self-hosted serif/sans subset assets', css.includes('/fonts/taohuo-serif-sc.woff2') && css.includes('/fonts/taohuo-sans-sc.woff2') && !/fonts\.googleapis|fonts\.gstatic|cdnjs|unpkg\.com|https?:\/\//i.test(css));
  for (const font of ['taohuo-serif-sc.woff2', 'taohuo-sans-sc.woff2']) { const rel = '03-reference/public/fonts/' + font; const buf = bytes(rel); check('self-hosted font ' + font, buf.length > 100000 && buf.toString('ascii', 0, 4) === 'wOF2', buf.length + 'B wOF2'); }
  check('OFL texts included in runtime and provenance', ['03-reference/public/fonts/OFL-NotoSerifSC.txt', '03-reference/public/fonts/OFL-NotoSansSC.txt', '05-provenance/licenses/OFL-1.1.txt'].every((f) => read(f).includes('SIL OPEN FONT LICENSE') || read(f).includes('OPEN FONT LICENSE')));
}

// 6. Rubric: exactly 30 yes/no criteria and negative calibration
let rubric = null; try { rubric = json('04-rubric/rubric.json'); } catch (e) { check('rubric JSON parse', false, String(e.message || e)); }
if (rubric) {
  const items = rubric.items || []; const ids = items.map((x) => x.id); const dims = { VIS: items.filter((x) => x.id.startsWith('VIS-')).length, FUN: items.filter((x) => x.id.startsWith('FUN-')).length, FIN: items.filter((x) => x.id.startsWith('FIN-')).length };
  const fields = ['id', 'dimension', 'title', 'expectation', 'noEvidence', 'checkMethod', 'evidence', 'passRule'];
  check('rubric has visual 10 + functional 10 + quantitative 10 = 30 unique criteria', items.length === 30 && dims.VIS === 10 && dims.FUN === 10 && dims.FIN === 10 && new Set(ids).size === 30, JSON.stringify(dims));
  check('every criterion has expectation, negative evidence, check method and evidence pointer', items.every((x) => fields.every((f) => typeof x[f] === 'string' && x[f].trim().length > 0)) && items.every((x) => x.weight === 1));
  check('each calibration challenge points at an existing targeted criterion', ['CAL-01:FIN-02', 'CAL-02:FUN-03', 'CAL-03:FIN-09'].every((p) => { const [cal, id] = p.split(':'); return rubric.meta.calibrationMap[cal] === id && ids.includes(id); }));
}
let calibration = null; try { calibration = json('04-rubric/calibration/evidence/calibration-result.json'); } catch (e) { check('calibration result JSON parse', false, String(e.message || e)); }
if (calibration) {
  const s = calibration.summary || {}, rows = calibration.rows || [];
  check('three wrong variants rejected while same predicates pass baseline', s.baselinePass === 3 && s.baselineTotal === 3 && s.mutantsPassed === 0 && s.mutantsTotal === 3 && rows.length === 3 && rows.every((r) => r.baselinePass === true && r.mutantPass === false), rows.map((r) => r.calibrationId + '=' + r.mutant).join(', '));
  check('calibration log records final pass and target ids', ['CAL-01', 'CAL-02', 'CAL-03', 'RESULT PASS', 'FIN-02', 'FUN-03', 'FIN-09'].every((m) => read('04-rubric/calibration/evidence/calibration.log').includes(m)));
}

// 7. Provenance and licenses
let third = []; try { third = parseCSV(read('05-provenance/THIRD-PARTY.csv')); } catch (e) {}
const thirdRows = third.slice(1); const thirdBad = thirdRows.filter((r) => r.length !== 5 || r.some((x) => !String(x).trim()));
let lockCount = null; try { const lock = json('03-reference/package-lock.json'); lockCount = Object.keys(lock.packages || {}).filter((k) => k !== '').length; } catch (e) {}
check('third-party inventory lists every locked npm entry with a declared license', thirdRows.length === lockCount && thirdRows.length >= 70 && thirdBad.length === 0 && thirdRows.every((r) => r[2] !== 'UNKNOWN' && r[2] !== 'UNLICENSED'), 'rows=' + thirdRows.length + ' lock=' + lockCount);
let auth = ''; try { auth = read('05-provenance/AUTHORIZATION.md'); } catch (e) {}
check('authorization text states original scope, CC BY 4.0 + explicit AI permission, MIT code, OFL fonts and third-party boundary', ['CC BY 4.0', 'AI 训练、评测与改写', 'MIT License', 'SIL Open Font License 1.1', '第三方依赖', '原创'].every((m) => auth.includes(m)));
check('bundled license texts are present and substantive', ['05-provenance/licenses/MIT.txt', '05-provenance/licenses/CC-BY-4.0.txt', '05-provenance/licenses/OFL-1.1.txt'].every((f) => read(f).length > 800) && read('05-provenance/licenses/MIT.txt').includes('LumenWorks') && read('05-provenance/licenses/CC-BY-4.0.txt').includes('Creative Commons Attribution 4.0'));
let sourceRows = []; try { sourceRows = parseCSV(read('05-provenance/FILE-SOURCES.csv')); } catch (e) {}
const srcHeader = sourceRows[0] || []; const srcRows = sourceRows.slice(1); const srcMap = new Map(); const dupSources = [];
for (const row of srcRows) { if (srcMap.has(row[0])) dupSources.push(row[0]); srcMap.set(row[0], row); }
const srcMissing = files.filter((f) => !srcMap.has(f)); const srcExtra = [...srcMap.keys()].filter((f) => !fileSet.has(f));
check('FILE-SOURCES.csv schema has one provenance row per publishable file', JSON.stringify(srcHeader) === JSON.stringify(['path', 'kind', 'origin', 'author_or_holder', 'license', 'method_or_evidence']) && srcRows.length === files.length && dupSources.length === 0 && srcMissing.length === 0 && srcExtra.length === 0, 'rows=' + srcRows.length + ' candidates=' + files.length + (srcMissing.length ? ' missing=' + srcMissing.slice(0, 4).join(',') : '') + (srcExtra.length ? ' extra=' + srcExtra.slice(0, 4).join(',') : ''));
check('every provenance row has non-empty metadata with valid origin vocabulary', srcRows.every((r) => r.length === 6 && r.slice(0, 5).every((x) => String(x).trim()) && ['original', 'generated', 'captured', 'upstream'].includes(r[2])) && dupSources.length === 0);

// 8. Verification logs are actual result summaries with exit markers
function expectLog(rel, markers, label = rel) {
  if (!exists(rel)) { check('verification log ' + label, false, 'missing'); return; }
  const t = read(rel); const absent = markers.filter((m) => !t.includes(m));
  check('verification log ' + label, absent.length === 0, absent.length ? 'lacks ' + absent.join(' / ') : markers.join(' + '));
}
expectLog('verification/catalog-check-output.txt', ['RESULT: PASS', 'EXIT=0', 'four-items-express', '405.75', 'EXIT=0']);
expectLog('verification/test-output.txt', ['Test Files  6 passed (6)', 'Tests  91 passed (91)', 'EXIT=0']);
expectLog('verification/build-output.txt', ['tsc --noEmit', 'built in', 'EXIT=0']);
expectLog('verification/e2e-output.txt', ['Running 16 tests', '16 passed', 'EXIT=0']);
const cleanLogs = ['clean-install-output.txt', 'clean-test-output.txt', 'clean-build-output.txt', 'clean-e2e-output.txt', 'clean-check-package-output.txt', 'clean-preview-output.txt'];
const presentClean = cleanLogs.filter((f) => exists('verification/' + f));
if (presentClean.length === 0) { console.log('INFO  clean-clone logs are not present in this initial clone; final sync adds them together'); }
else {
  check('clean-clone verification log set is complete', presentClean.length === cleanLogs.length, presentClean.join(', '));
  expectLog('verification/clean-install-output.txt', ['EXIT=0'], 'clean npm ci');
  expectLog('verification/clean-test-output.txt', ['Test Files  6 passed (6)', 'Tests  91 passed (91)', 'EXIT=0'], 'clean npm test');
  expectLog('verification/clean-build-output.txt', ['tsc --noEmit', 'built in', 'EXIT=0'], 'clean npm run build');
  expectLog('verification/clean-e2e-output.txt', ['Running 16 tests', '16 passed', 'EXIT=0'], 'clean e2e via preview');
  expectLog('verification/clean-check-package-output.txt', ['RESULT PASS', 'FAIL 0', 'EXIT=0'], 'clean check-package');
  expectLog('verification/clean-preview-output.txt', ['HTTP_STATUS=200', 'HTML_HAS_ROOT=1', 'EXIT=0'], 'clean preview HTTP smoke');
}
check('README and verification docs explain package, commands, authorization and evidence', read('README.md').includes('苔火陶社') && read('README.md').includes('check-package') && read('verification/README.md').includes('日志脱敏声明') && read('05-provenance/README.md').includes('FILE-SOURCES.csv'));

console.log('');
console.log('Checks passed: ' + passed + ' / ' + (passed + failures.length));
console.log('FAIL ' + failures.length);
if (failures.length === 0) { console.log('RESULT PASS'); process.exitCode = 0; } else { console.log('RESULT FAIL'); process.exitCode = 1; }