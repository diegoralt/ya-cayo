import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/py-test.sh', import.meta.url));

async function smoke(t, truncate) {
  const server = http.createServer((req, res) => {
    if (truncate && req.url === '/') {
      res.writeHead(200, { 'content-length': 100 });
      res.write('cut', () => res.destroy());
      return;
    }
    res.writeHead({ '/api/orders': 401, '/api/payment/smoke-check': 404 }[req.url] ?? 200).end('ok');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  return new Promise((r) => execFile('sh', [script, '--smoke', `http://127.0.0.1:${server.address().port}`],
    (err) => r(err ? err.code : 0)));
}

test('py-test --smoke: complete responses pass', async (t) => assert.equal(await smoke(t, false), 0));
test('py-test --smoke: a page cut after its 200 headers fails', async (t) => assert.equal(await smoke(t, true), 1));
