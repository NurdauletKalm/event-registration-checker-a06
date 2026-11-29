// Loads the fictional seed data from shared/contract.json (same data as the low-code build).
export async function loadSeed(url = './shared/contract.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('seed data unavailable');
  const c = await res.json();
  return { events: c.events, registrations: c.registrations, tests: c.tests };
}
