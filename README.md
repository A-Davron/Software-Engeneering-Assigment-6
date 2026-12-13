# Software-Engeneering-Assigment-6

CS360 Assignment 6 — code improvement. A maintenance-request report CLI,
refactored without changing a single character of its output.

## Running it

```bash
npm install
npm run lint     # ESLint, static analysis
npm test         # node --test, 4 tests
npm start        # prints the sample report
```

`npm start` reads `data/requests.json` with a fixed clock
(`--now 2026-11-24T12:00:00Z`) so the output is reproducible.

## What was done

Four behaviour-preserving refactors, one per commit, on the `refactor`
branch, each verified with `npm test` and a diff of the CLI output against
the pre-refactor baseline.

| | Before | After |
| --- | --- | --- |
| ESLint warnings | 9 | 0 |
| Tests | 4 passing | 4 passing |
| `npm start` output | reference | byte-identical |
| `buildMaintenanceReport` | 81 lines, complexity 17 | 14 lines, complexity 2 |

- **RF-01** — the same date arithmetic was written out in `format.js` and
  `week.js`; it now lives once in `src/time.js`.
- **RF-02** — `buildMaintenanceReport` counted, prioritised, sorted and
  rendered in one 81-line function; those are now four named steps.
- **RF-03** — thresholds (`72`, `24`), ranks and labels were literals spread
  over three files; `src/policy.js` owns them.
- **RF-04** — `d`, `n` and `x` became domain names, and the priority
  `if`/`else` chain became the named predicates `isHighPriority` and
  `isMediumPriority`.

Full write-up, with the lint evidence and the exact source lines for each
smell: **[`refactoring-notes.md`](refactoring-notes.md)**.

## Layout

| File | Responsibility |
| --- | --- |
| `src/policy.js` | thresholds, ranks, labels, domain string values |
| `src/time.js` | date arithmetic (`hoursSince`, `MS_PER_HOUR`) |
| `src/format.js` | presentation of a single value (`formatAge`) |
| `src/week.js` | the overdue rule |
| `src/report.js` | analyse → summarise → sort → format pipeline |
| `src/cli.js` | argument parsing and I/O |
| `test/report.test.js` | the starter suite, unchanged |
| `evidence/` | before and after lint, test and CLI output |
