export default {
  // Appsmith JS Object "Reg" — same contract as shared/contract.json (fictional data only, no APIs, no secrets).
  // Widgets it reads: StudentInput, EventInput, SeatsInput (Input widgets, single-line text).
  SEED_EVENTS: [
    { id: 'EV-101', title: 'Intro to Robotics Workshop', capacity: 10, status: 'OPEN' },
    { id: 'EV-102', title: 'Hackathon Kickoff', capacity: 30, status: 'OPEN' },
    { id: 'EV-103', title: 'Career Talk', capacity: 20, status: 'CLOSED' },
    { id: 'EV-104', title: 'Chess Club Night', capacity: 8, status: 'OPEN' },
  ],
  SEED_REGS: [
    { studentId: 'S1001', eventId: 'EV-101', seats: 4 },
    { studentId: 'S1002', eventId: 'EV-101', seats: 3 },
    { studentId: 'S1003', eventId: 'EV-102', seats: 4 },
    { studentId: 'S1004', eventId: 'EV-102', seats: 26 },
    { studentId: 'S1005', eventId: 'EV-103', seats: 5 },
  ],
  registrations: [
    { studentId: 'S1001', eventId: 'EV-101', seats: 4 },
    { studentId: 'S1002', eventId: 'EV-101', seats: 3 },
    { studentId: 'S1003', eventId: 'EV-102', seats: 4 },
    { studentId: 'S1004', eventId: 'EV-102', seats: 26 },
    { studentId: 'S1005', eventId: 'EV-103', seats: 5 },
  ],
  view: [
    { code: 'EV-101', title: 'Intro to Robotics Workshop', capacity: 10, taken: 7, left: 3, status: 'OPEN' },
    { code: 'EV-102', title: 'Hackathon Kickoff', capacity: 30, taken: 30, left: 0, status: 'OPEN' },
    { code: 'EV-103', title: 'Career Talk', capacity: 20, taken: 5, left: 15, status: 'CLOSED' },
    { code: 'EV-104', title: 'Chess Club Night', capacity: 8, taken: 0, left: 8, status: 'OPEN' },
  ],
  result: { accepted: null, code: '', message: 'Enter a request and press Register.', remaining: null },

  remaining(regs, eventId) {
    const ev = this.SEED_EVENTS.find((e) => e.id === eventId);
    if (!ev) return null;
    return ev.capacity - regs.filter((r) => r.eventId === eventId).reduce((s, r) => s + r.seats, 0);
  },

  // Pure decision: returns { decision, regs } and never mutates the regs it receives.
  decide(regs, studentText, eventText, seatsText) {
    try {
      const st = String(studentText ?? '').trim();
      const et = String(eventText ?? '').trim();
      const s = String(seatsText ?? '').trim();
      const no = (code, message, remaining) => ({ decision: { accepted: false, code, message, remaining }, regs });
      // Checked on the original ASCII text before upper-casing (review finding F6).
      if (!/^[Ss][0-9]{4}$/.test(st)) return no('INVALID_STUDENT_ID', 'Enter a student ID as S followed by 4 digits, e.g. S2001.', null);
      if (!/^[Ee][Vv]-[0-9]{3}$/.test(et)) return no('INVALID_EVENT_ID', 'Enter an event code as EV- followed by 3 digits, e.g. EV-101.', null);
      const studentId = st.toUpperCase();
      const eventId = et.toUpperCase();
      const seats = /^[1-9][0-9]*$/.test(s) ? Number(s) : NaN;
      if (!Number.isInteger(seats) || seats < 1 || seats > 4) return no('INVALID_SEATS', 'Seats must be a whole number from 1 to 4.', null);
      const ev = this.SEED_EVENTS.find((e) => e.id === eventId);
      if (!ev) return no('UNKNOWN_EVENT', 'No event with this code exists. Check the event list.', null);
      const left = this.remaining(regs, ev.id);
      if (ev.status !== 'OPEN') return no('EVENT_CLOSED', 'Registration for ' + ev.id + ' is closed.', left);
      if (regs.some((r) => r.eventId === ev.id && r.studentId === studentId)) return no('DUPLICATE', studentId + ' is already registered for ' + ev.id + '.', left);
      if (seats > left) return no('NOT_ENOUGH_SEATS', 'Only ' + left + ' seat(s) left for ' + ev.id + '; you asked for ' + seats + '.', left);
      return {
        decision: { accepted: true, code: 'OK', message: studentId + ' registered ' + seats + ' seat(s) for ' + ev.id + ' (' + ev.title + '). ' + (left - seats) + ' left.', remaining: left - seats },
        regs: regs.concat([{ studentId, eventId: ev.id, seats }]),
      };
    } catch (e) {
      return { decision: { accepted: false, code: 'SYSTEM_ERROR', message: 'The request could not be processed. Nothing was changed; please try again.', remaining: null }, regs };
    }
  },

  buildView(regs) {
    return this.SEED_EVENTS.map((e) => {
      const left = this.remaining(regs, e.id);
      return { code: e.id, title: e.title, capacity: e.capacity, taken: e.capacity - left, left, status: e.status };
    });
  },

  // Bound to the Register button onClick.
  submit() {
    const out = this.decide(this.registrations, StudentInput.text, EventInput.text, SeatsInput.text);
    this.registrations = out.regs;
    this.result = out.decision;
    this.view = this.buildView(out.regs);
    return out.decision;
  },

  // Bound to the Reset button onClick.
  reset() {
    this.registrations = this.SEED_REGS.map((r) => ({ ...r }));
    this.view = this.buildView(this.registrations);
    this.result = { accepted: null, code: '', message: 'Demo data reset.', remaining: null };
  },

  // Runs T1–T10 in order on a private copy of the seed (does not touch live data). Bind to a Table widget.
  selfTest() {
    const cases = [
      ['T1', 'S2001', 'EV-101', '2', true, 'OK', 1],
      ['T2', 'S2001', 'EV-101', '1', false, 'DUPLICATE', 1],
      ['T3', 'S2002', 'EV-101', '1', true, 'OK', 0],
      ['T4', 'S2003', 'EV-101', '1', false, 'NOT_ENOUGH_SEATS', 0],
      ['T5', 'S2004', 'EV-104', '4', true, 'OK', 4],
      ['T6', 'S2005', 'EV-104', '5', false, 'INVALID_SEATS', null],
      ['T7', 'S2005', 'EV-104', '0', false, 'INVALID_SEATS', null],
      ['T8', '2005', 'EV-104', '1', false, 'INVALID_STUDENT_ID', null],
      ['T9', 'S2006', 'EV-103', '1', false, 'EVENT_CLOSED', 15],
      ['T10', 'S2006', 'EV-999', '1', false, 'UNKNOWN_EVENT', null],
    ];
    let regs = this.SEED_REGS.map((r) => ({ ...r }));
    return cases.map(([id, st, ev, se, acc, code, rem]) => {
      const out = this.decide(regs, st, ev, se);
      regs = out.regs;
      const d = out.decision;
      const ok = d.accepted === acc && d.code === code && d.remaining === rem;
      return { id, student: st, event: ev, seats: se, expected: code, observed: d.code, left: d.remaining === null ? '-' : String(d.remaining), result: ok ? 'PASS' : 'FAIL' };
    });
  },
};
