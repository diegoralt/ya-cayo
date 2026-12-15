// Fails (exit 1) on any visual-check finding other than the known one-label "wrap" of the three payment tiles (matriz-T6).
// node test-support/visual-check.mjs --out r.json [--zoom 2]; node test-support/visual-gate.mjs r.json
import { readFileSync } from 'node:fs';
const r = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const bad = Object.entries(r).flatMap(([p, f]) => f.filter((x) => x.k !== 'wrap' || !/#(cobrar|efectivo|transferencia) /.test(x.s)).map((x) => `${p} ${JSON.stringify(x)}`));
console.log(bad.length ? bad.join('\n') : 'solo los «wrap» conocidos de los tres tiles');
process.exit(bad.length ? 1 : 0);
