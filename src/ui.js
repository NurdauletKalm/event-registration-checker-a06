// User-facing output layer: reads the form, calls the core logic, renders results.
// All text is written with textContent (never innerHTML), so input cannot inject markup.
import { register, remainingSeats } from './registration.js';
import { loadSeed } from './data.js';

const $ = (id) => document.getElementById(id);
let seed = null;
let state = null;
let tests = [];

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = String(text);
  if (cls) n.className = cls;
  return n;
}

function renderEvents() {
  const body = $('events-body');
  body.replaceChildren();
  for (const ev of state.events) {
    const tr = el('tr');
    const left = remainingSeats(state, ev.id);
    [ev.id, ev.title, ev.capacity, ev.capacity - left, left, ev.status].forEach((v, i) =>
      tr.append(el('td', v, i === 5 ? (v === 'OPEN' ? 'status open' : 'status closed') : undefined)),
    );
    body.append(tr);
  }
  const list = $('registrations');
  list.replaceChildren(...state.registrations.map((r) => el('li', `${r.studentId} → ${r.eventId} (${r.seats} seat${r.seats === 1 ? '' : 's'})`)));
  $('reg-count').textContent = String(state.registrations.length);
}

function showDecision(d) {
  const box = $('result');
  box.hidden = false;
  box.className = d.accepted ? 'result ok' : 'result fail';
  box.dataset.code = d.code;
  $('result-title').textContent = d.accepted ? 'Accepted' : 'Rejected';
  $('result-code').textContent = d.code;
  $('result-message').textContent = d.message;
  $('result-remaining').textContent = d.remaining === null ? '' : `Seats left for this event: ${d.remaining}`;
}

function submit(e) {
  e.preventDefault();
  const out = register(state, { studentId: $('student').value, eventId: $('event').value, seats: $('seats').value });
  state = out.state;
  showDecision(out.decision);
  renderEvents();
}

function reset() {
  state = structuredClone(seed);
  $('result').hidden = true;
  renderEvents();
}

function renderPresets() {
  const wrap = $('presets');
  for (const t of tests) {
    const b = el('button', `${t.id}: ${t.studentId} · ${t.eventId} · ${t.seats}`, 'preset');
    b.type = 'button';
    b.dataset.test = t.id;
    b.title = t.kind;
    b.addEventListener('click', () => {
      $('student').value = t.studentId;
      $('event').value = t.eventId;
      $('seats').value = t.seats;
    });
    wrap.append(b);
  }
}

async function main() {
  try {
    const s = await loadSeed();
    tests = s.tests;
    seed = Object.freeze({ events: s.events, registrations: s.registrations });
    state = structuredClone(seed);
    renderPresets();
    renderEvents();
    $('form').addEventListener('submit', submit);
    $('reset').addEventListener('click', reset);
  } catch {
    $('load-error').hidden = false; // failure handling: data could not be loaded
    $('submit').disabled = true;
  }
}
main();
