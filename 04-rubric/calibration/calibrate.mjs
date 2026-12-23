#!/usr/bin/env node
// Deterministic calibration: baseline implementations must satisfy the rubric predicates;
// known-wrong variants must be rejected by those same predicates.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { pathToFileURL } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const m = await import(pathToFileURL(path.join(dir, 'wrong-variants.mjs')).href);
const rows = [
  { calibrationId: 'CAL-01', title: '折前额免运', mutant: 'wrongShippingBasisBeforeDiscount', challengedRubricId: 'FIN-02', ...m.runCal01() },
  { calibrationId: 'CAL-02', title: '售罄仍可加购', mutant: 'wrongAddSoldOut', challengedRubricId: 'FUN-03', ...m.runCal02() },
  { calibrationId: 'CAL-03', title: '提交非幂等', mutant: 'wrongSubmitNonIdempotent', challengedRubricId: 'FIN-09', ...m.runCal03() },
];
const result = { meta: { id: 'taohuo-8292-calibration', version: '1.0.0', method: 'baseline must pass; known-wrong variant must fail the same predicate', executedWith: process.version }, summary: { baselinePass: rows.filter(r => r.baselinePass).length, baselineTotal: rows.length, mutantsPassed: rows.filter(r => r.mutantPass).length, mutantsTotal: rows.length }, rows };
const outDir = path.join(dir, 'evidence'); fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'calibration-result.json'), JSON.stringify(result, null, 2) + '\n');
for (const r of rows) {
  console.log('[' + r.calibrationId + '] ' + r.title + ' -> challenges ' + r.challengedRubricId);
  console.log('  baseline=' + (r.baselinePass ? 'PASS' : 'FAIL') + ' | wrong-variant=' + (r.mutantPass ? 'WRONG-ACCEPTED' : 'REJECTED'));
  if (r.calibrationId === 'CAL-01') console.log('  correct: discounted=' + r.correct.discounted + ' shipping=' + r.correct.shipping + ' total=' + r.correct.total + ' | wrong: discounted=' + r.wrong.discounted + ' shipping=' + r.wrong.shipping + ' total=' + r.wrong.total);
  if (r.calibrationId === 'CAL-02') console.log('  sold-out correct added=' + r.correct.soldOut.added + ' items=' + JSON.stringify(r.correct.soldOut.items) + ' | wrong added=' + r.wrong.soldOut.added + ' items=' + JSON.stringify(r.wrong.soldOut.items));
  if (r.calibrationId === 'CAL-03') console.log('  correct: orders=' + r.correct.finalState.orders.length + ' stock=' + r.correct.finalState.inventory['TH-C01-SW-02'] + ' results=' + r.correct.results.join(',') + ' | wrong: orders=' + r.wrong.finalState.orders.length + ' stock=' + r.wrong.finalState.inventory['TH-C01-SW-02'] + ' results=' + r.wrong.results.join(','));
}
const ok = result.summary.baselinePass === rows.length && result.summary.mutantsPassed === 0;
console.log('RESULT ' + (ok ? 'PASS' : 'FAIL') + ' baseline=' + result.summary.baselinePass + '/' + result.summary.baselineTotal + ' wrong-variants-rejected=' + (result.summary.mutantsTotal - result.summary.mutantsPassed) + '/' + result.summary.mutantsTotal);
process.exit(ok ? 0 : 1);
