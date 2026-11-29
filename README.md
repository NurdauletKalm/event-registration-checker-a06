# Student Event Registration Checker — Assignment #06

Software Engineering, Assignment #06: AI-enabled software engineering, agentic code review, security and
code-based versus low-code evaluation.
Student: **Nurdaulet Kalmurzaev (24B031830)**, practice group Tuesday 16:00–19:00.

One feature, built twice: a student registers 1–4 seats for a fictional campus event. The system accepts or
rejects the request with a reason code. All data is fictional and resets on reload. There is no login, no
database and no external API.

- **Live demo, code-based:** https://nurdauletkalm.github.io/event-registration-checker-a06/
- **Live demo, low-code (Appsmith):** https://app.appsmith.com/app/event-registration-checker-final/page1-6b0c69c7fb2db5363e57e9ae
- **Report:** `Kalmurzaev_Nurdaulet_Assignment06.docx`, submitted separately. Evidence is in `docs/`.

## Run and build

Requires Node.js 20 or newer. There are no runtime or dev dependencies.

```bash
npm start        # http://127.0.0.1:8080  (static server: serves only index.html, src/, shared/)
npm test         # 13 tests: T1–T10 contract, state safety, validation, review-fix regressions
npm run check    # syntax check of all source files
```

There is no build step. `index.html` loads ES modules from `src/`. CI (`.github/workflows/pages.yml`) runs
the checks and tests on Node 20 and 22, then publishes `index.html`, `src/` and `shared/` to GitHub Pages.

## Structure

| Layer | File | Responsibility |
|---|---|---|
| Contract | `shared/contract.json` | fictional events and registrations, reason codes, test cases T1–T10 (shared with the low-code build) |
| Input validation | `src/validation.js` | raw strings → validated request, or reason code + safe message |
| Core logic | `src/registration.js` | `register(state, request)` → decision + next state; never mutates the input state |
| User-facing output | `src/ui.js`, `index.html`, `src/styles.css` | form, results, events table (textContent only) |
| Local server | `scripts/serve.js` | allowlisted static server with security headers |
| Low-code build | `lowcode/Reg.jsobject.js`, `lowcode/appsmith-export.json` | Appsmith JS Object and application export |
| Tests | `tests/*.test.js` | `node:test` suites |
