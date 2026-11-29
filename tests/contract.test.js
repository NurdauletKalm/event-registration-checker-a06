// Common test suite T1–T10 (run in order on fresh seed data), driven by shared/contract.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register, remainingSeats } from '../src/registration.js';
import { validateRequest } from '../src/validation.js';

const contract = JSON.parse(readFileSync(new URL('../shared/contract.json', import.meta.url), 'utf8'));
const freshSeed = () => structuredClone({ events: contract.events, registrations: contract.registrations });

test('T1–T10 in sequence match the shared contract', () => {
  let state = freshSeed();
  for (const t of contract.tests) {
    const out = register(state, t);
    assert.deepEqual(
      { accepted: out.decision.accepted, code: out.decision.code, remaining: out.decision.remaining },
      t.expect,
      t.id,
    );
    assert.ok(out.decision.message.length > 0, `${t.id} has a message`);
    state = out.state;
  }
});

test('rejected requests never change state (same object returned)', () => {
  const state = freshSeed();
  for (const raw of [{ studentId: 'x', eventId: 'EV-101', seats: '1' }, { studentId: 'S1001', eventId: 'EV-101', seats: '1' }, { studentId: 'S2000', eventId: 'EV-103', seats: '1' }]) {
    assert.equal(register(state, raw).state, state);
  }
});

test('accepted request does not mutate the previous state', () => {
  const state = freshSeed();
  const before = JSON.stringify(state);
  const out = register(state, { studentId: 'S3000', eventId: 'EV-104', seats: '1' });
  assert.equal(out.decision.code, 'OK');
  assert.equal(JSON.stringify(state), before);
  assert.equal(out.state.registrations.length, state.registrations.length + 1);
});

test('corrupted data -> SYSTEM_ERROR, nothing changed', () => {
  const broken = { events: null, registrations: [] };
  const out = register(broken, { studentId: 'S3000', eventId: 'EV-101', seats: '1' });
  assert.equal(out.decision.code, 'SYSTEM_ERROR');
  assert.equal(out.state, broken);
  assert.ok(!/TypeError|null/.test(out.decision.message));
});

test('validation edge cases', () => {
  const cases = [
    [{ studentId: ' s2001 ', eventId: 'ev-101', seats: ' 1 ' }, true],
    [{ studentId: 'S20011', eventId: 'EV-101', seats: '1' }, 'INVALID_STUDENT_ID'],
    [{ studentId: '<b>S2001</b>', eventId: 'EV-101', seats: '1' }, 'INVALID_STUDENT_ID'],
    [{ studentId: 'S2001', eventId: 'EV101', seats: '1' }, 'INVALID_EVENT_ID'],
    [{ studentId: 'S2001', eventId: 'EV-101', seats: '1.5' }, 'INVALID_SEATS'],
    [{ studentId: 'S2001', eventId: 'EV-101', seats: '-1' }, 'INVALID_SEATS'],
    [{ studentId: 'S2001', eventId: 'EV-101', seats: '' }, 'INVALID_SEATS'],
    [{}, 'INVALID_STUDENT_ID'],
  ];
  for (const [raw, want] of cases) {
    const v = validateRequest(raw);
    if (want === true) assert.equal(v.ok, true);
    else assert.equal(v.code, want, JSON.stringify(raw));
  }
});

test('remainingSeats', () => {
  const s = freshSeed();
  assert.equal(remainingSeats(s, 'EV-101'), 3);
  assert.equal(remainingSeats(s, 'EV-102'), 0);
  assert.equal(remainingSeats(s, 'EV-999'), null);
});
