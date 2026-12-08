// node test.js : runs every case in cases.json against code.js, plus the same-push re-evaluation check.
const fs = require('fs'), path = require('path');
const makeRunner = require('./sandbox.js');
const run = makeRunner(fs.readFileSync(path.join(__dirname, 'code.js'), 'utf8'));
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases.json'), 'utf8'));
let fail = 0;
for (const c of cases) {
  const got = run(c.data, { dataLayer: c.dataLayer, localStorage: Object.assign({}, c.localStorage || {}) });
  const ok = JSON.stringify(got) === JSON.stringify(c.expect);
  if (!ok) fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + c.name + (ok ? '' : '\n   got ' + JSON.stringify(got) + '\n   expected ' + JSON.stringify(c.expect)));
}
// Same push evaluated twice must not count as a duplicate; a second push with the same id must.
const env = { dataLayer: cases[0].dataLayer, localStorage: {}, templateStorage: {} };
const d = { output: 'summary', checkValue: true, tolerance: '5', checkDuplicates: true };
const a = run(d, env), b = run(d, env);
env.dataLayer = Object.assign({}, env.dataLayer, { 'gtm.uniqueEventId': 12 });
const c2 = run(d, env);
const dupOk = a === 'ok' && b === 'ok' && c2 === 'duplicate_transaction';
if (!dupOk) fail++;
console.log((dupOk ? 'PASS ' : 'FAIL ') + 'Re-evaluating one push is not a duplicate, a second push is' + (dupOk ? '' : ` (${a}, ${b}, ${c2})`));
process.exit(fail ? 1 : 0);
