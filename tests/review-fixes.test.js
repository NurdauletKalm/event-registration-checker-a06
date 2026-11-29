// Regression tests for the confirmed agentic-review findings (written to FAIL on the pre-fix code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { register } from '../src/registration.js';
import { validateRequest } from '../src/validation.js';
import { handle, root } from '../scripts/serve.js';

async function withServer(fn) {
  const srv = createServer((req, res) => handle(req, res));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try { await fn(base); } finally { srv.close(); }
}

test('F1: malformed percent-escape returns 400 and the server keeps running', async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(base + '/%')).status, 400);
    assert.equal((await fetch(base + '/')).status, 200);
  });
});

test('F2: sibling directory with the same name prefix cannot be read', async () => {
  const sibling = join(root, '..', basename(root) + '-old');
  mkdirSync(sibling, { recursive: true });
  writeFileSync(join(sibling, 'secret.txt'), 'fictional');
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/..%2F${basename(root)}-old%2Fsecret.txt`)).status, 404);
  });
});

test('F3: only app files are served (.git, docs, tests, package files are not)', async () => {
  await withServer(async (base) => {
    for (const p of ['/.git/config', '/docs/evidence/timing-log.txt', '/tests/contract.test.js', '/package.json', '/scripts/serve.js']) {
      assert.equal((await fetch(base + p)).status, 404, p);
    }
    for (const p of ['/', '/src/ui.js', '/shared/contract.json']) assert.equal((await fetch(base + p)).status, 200, p);
  });
});

test('F8: security headers are sent', async () => {
  await withServer(async (base) => {
    const r = await fetch(base + '/');
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
    assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  });
});

test('F4: corrupted data that does not throw fails closed with SYSTEM_ERROR', () => {
  const broken = { events: [{ id: 'EV-101', title: 't', status: 'OPEN' }], registrations: [] };
  const out = register(broken, { studentId: 'S2001', eventId: 'EV-101', seats: '1' });
  assert.equal(out.decision.code, 'SYSTEM_ERROR');
  assert.equal(out.state, broken);
  const stringSeats = { events: [{ id: 'EV-101', title: 't', capacity: 10, status: 'OPEN' }], registrations: [{ studentId: 'S1', eventId: 'EV-101', seats: '2' }] };
  assert.equal(register(stringSeats, { studentId: 'S2001', eventId: 'EV-101', seats: '1' }).decision.code, 'SYSTEM_ERROR');
});

test('F6: look-alike characters and leading zeros are rejected', () => {
  assert.equal(validateRequest({ studentId: 'ſ2001', eventId: 'EV-101', seats: '1' }).code, 'INVALID_STUDENT_ID');
  assert.equal(validateRequest({ studentId: 'S2001', eventId: 'EV-101', seats: '0004' }).code, 'INVALID_SEATS');
  assert.equal(validateRequest({ studentId: 's2001', eventId: 'ev-101', seats: '4' }).ok, true);
});

test('F9: rejection messages never echo raw input', () => {
  for (const s of ['<b>S2001</b>', 'S2001"><script>x</script>']) {
    const v = validateRequest({ studentId: s, eventId: 'EV-101', seats: '1' });
    assert.ok(!v.message.includes('<'), v.message);
  }
});
