// Input validation layer: raw form strings -> validated request, or a reason code + safe message.
// Pure functions. Raw user input is never copied into messages.

export const LIMITS = { minSeats: 1, maxSeats: 4 };
const STUDENT_ID = /^S\d{4}$/;
const EVENT_ID = /^EV-\d{3}$/;

/** @returns {{ok: true, studentId: string, eventId: string, seats: number} | {ok: false, code: string, message: string}} */
export function validateRequest(raw) {
  const studentId = String(raw?.studentId ?? '').trim().toUpperCase();
  const eventId = String(raw?.eventId ?? '').trim().toUpperCase();
  const seatsText = String(raw?.seats ?? '').trim();

  if (!STUDENT_ID.test(studentId)) {
    return { ok: false, code: 'INVALID_STUDENT_ID', message: 'Enter a student ID as S followed by 4 digits, e.g. S2001.' };
  }
  if (!EVENT_ID.test(eventId)) {
    return { ok: false, code: 'INVALID_EVENT_ID', message: 'Enter an event code as EV- followed by 3 digits, e.g. EV-101.' };
  }
  const seats = /^\d+$/.test(seatsText) ? Number(seatsText) : NaN;
  if (!Number.isInteger(seats) || seats < LIMITS.minSeats || seats > LIMITS.maxSeats) {
    return { ok: false, code: 'INVALID_SEATS', message: `Seats must be a whole number from ${LIMITS.minSeats} to ${LIMITS.maxSeats}.` };
  }
  return { ok: true, studentId, eventId, seats };
}
