// Input validation layer: raw form strings -> validated request, or a reason code + safe message.
// Pure functions. Raw user input is never copied into messages.

export const LIMITS = { minSeats: 1, maxSeats: 4 };
// F6: patterns are checked case-insensitively on the ORIGINAL ASCII text, before toUpperCase(),
// so look-alike characters such as 'ſ' (U+017F) cannot be normalised into a valid ID.
const STUDENT_ID = /^[Ss][0-9]{4}$/;
const EVENT_ID = /^[Ee][Vv]-[0-9]{3}$/;
const SEATS = /^[1-9][0-9]*$/; // F6: no leading zeros ("0004")

/** @returns {{ok: true, studentId: string, eventId: string, seats: number} | {ok: false, code: string, message: string}} */
export function validateRequest(raw) {
  const studentText = String(raw?.studentId ?? '').trim();
  const eventText = String(raw?.eventId ?? '').trim();
  const seatsText = String(raw?.seats ?? '').trim();

  if (!STUDENT_ID.test(studentText)) {
    return { ok: false, code: 'INVALID_STUDENT_ID', message: 'Enter a student ID as S followed by 4 digits, e.g. S2001.' };
  }
  if (!EVENT_ID.test(eventText)) {
    return { ok: false, code: 'INVALID_EVENT_ID', message: 'Enter an event code as EV- followed by 3 digits, e.g. EV-101.' };
  }
  const studentId = studentText.toUpperCase();
  const eventId = eventText.toUpperCase();
  const seats = SEATS.test(seatsText) ? Number(seatsText) : NaN;
  if (!Number.isInteger(seats) || seats < LIMITS.minSeats || seats > LIMITS.maxSeats) {
    return { ok: false, code: 'INVALID_SEATS', message: `Seats must be a whole number from ${LIMITS.minSeats} to ${LIMITS.maxSeats}.` };
  }
  return { ok: true, studentId, eventId, seats };
}
