// Core logic: decides a registration and returns the NEXT state. The input state is never mutated,
// so a rejected or failed request cannot change data (all-or-nothing).
import { validateRequest } from './validation.js';

/** Seats still free for an event in a given state. */
export function remainingSeats(state, eventId) {
  const ev = state.events.find((e) => e.id === eventId);
  if (!ev) return null;
  const regs = state.registrations.filter((r) => r.eventId === eventId);
  if (!Number.isInteger(ev.capacity) || regs.some((r) => !Number.isInteger(r.seats))) return NaN; // F4: bad data -> NaN
  return ev.capacity - regs.reduce((sum, r) => sum + r.seats, 0);
}

/**
 * @param {{events: Array, registrations: Array}} state
 * @param {{studentId: string, eventId: string, seats: string|number}} raw
 * @returns {{decision: {accepted: boolean, code: string, message: string, remaining: number|null}, state: object}}
 */
export function register(state, raw) {
  try {
    const v = validateRequest(raw);
    if (!v.ok) return reject(state, v.code, v.message, null);

    const ev = state.events.find((e) => e.id === v.eventId);
    if (!ev) return reject(state, 'UNKNOWN_EVENT', 'No event with this code exists. Check the event list.', null);

    const remaining = remainingSeats(state, ev.id);
    // F4: corrupted data that does not throw (missing capacity, string seats) must fail closed.
    if (!Number.isInteger(remaining) || remaining < 0) throw new Error('inconsistent event data');
    if (ev.status !== 'OPEN') return reject(state, 'EVENT_CLOSED', `Registration for ${ev.id} is closed.`, remaining);
    if (state.registrations.some((r) => r.eventId === ev.id && r.studentId === v.studentId)) {
      return reject(state, 'DUPLICATE', `${v.studentId} is already registered for ${ev.id}.`, remaining);
    }
    if (v.seats > remaining) {
      return reject(state, 'NOT_ENOUGH_SEATS', `Only ${remaining} seat(s) left for ${ev.id}; you asked for ${v.seats}.`, remaining);
    }

    const next = { ...state, registrations: [...state.registrations, { studentId: v.studentId, eventId: ev.id, seats: v.seats }] };
    const left = remaining - v.seats;
    return {
      decision: { accepted: true, code: 'OK', message: `${v.studentId} registered ${v.seats} seat(s) for ${ev.id} (${ev.title}). ${left} left.`, remaining: left },
      state: next,
    };
  } catch {
    // Failure handling: corrupted data or an unexpected bug never leaks details and never changes state.
    return reject(state, 'SYSTEM_ERROR', 'The request could not be processed. Nothing was changed; please try again.', null);
  }
}

function reject(state, code, message, remaining) {
  return { decision: { accepted: false, code, message, remaining }, state };
}
