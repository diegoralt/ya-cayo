// Fails (exit 1) on any visual-check finding other than the known one-label "wrap" of the payment tiles and the manual-charge button inside a closed details (matriz-T6).
// node test-support/visual-check.mjs --out r.json [--zoom 2]; node test-support/visual-gate.mjs r.json
import { readFileSync } from 'node:fs';
const r = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const bad = Object.entries(r).flatMap(([p, f]) => f.filter((x) => x.k !== 'wrap' || !/#(cobrar|efectivo|transferencia|chargeManual) /.test(x.s)).map((x) => `${p} ${JSON.stringify(x)}`));
console.log(bad.length ? bad.join('\n') : 'solo los «wrap» conocidos de los tiles y del cobro manual');
process.exit(bad.length ? 1 : 0);
