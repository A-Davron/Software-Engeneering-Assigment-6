# Refactoring notes — CS360 Assignment 6

Behaviour-preserving improvement of the maintenance-report CLI. The sample
report is unchanged: every commit was checked with `npm test` and by diffing
`npm start` against the baseline captured before any edit.

- Baseline commit: `6483fe7` (unmodified starter on `main`)
- Work branch: `refactor`
- Evidence: [`evidence/`](evidence/)

| | Baseline | After |
| --- | --- | --- |
| ESLint warnings | 9 | 0 |
| Tests | 4 passing | 4 passing |
| `npm start` output | reference | byte-identical ([`evidence/cli-diff.txt`](evidence/cli-diff.txt)) |
| `buildMaintenanceReport` | 81 lines, 44 statements, complexity 17 | 14 lines, 6 statements, complexity 2 |
| Highest complexity anywhere | 17 | 4 (`summarize`) |

---

## 1. Static-analysis evidence

`npm run lint` on the untouched starter — full output in
[`evidence/before-lint.txt`](evidence/before-lint.txt):

```
src/format.js
   9:68  warning  No magic number: 3600000                                            no-magic-numbers

src/report.js
  28:8   warning  Function 'buildMaintenanceReport' has too many lines (81). Max 40    max-lines-per-function
  28:8   warning  Function 'buildMaintenanceReport' has too many statements (44). Max 18  max-statements
  28:8   warning  Function 'buildMaintenanceReport' has a complexity of 17. Max 6      complexity
  68:23  warning  No magic number: 72                                                  no-magic-numbers
  70:51  warning  No magic number: 24                                                  no-magic-numbers
  79:36  warning  No magic number: 3                                                   no-magic-numbers

src/week.js
  13:40  warning  No magic number: 3600000                                             no-magic-numbers
  13:51  warning  No magic number: 24                                                  no-magic-numbers

✖ 9 problems (0 errors, 9 warnings)
```

These nine warnings point at three of the four required smells directly
(long function, magic policy values, duplicated `3600000` arithmetic). The
fourth — unclear names — is not a lint rule, and was found by reading the
flagged function.

After the refactor, [`evidence/after-lint.txt`](evidence/after-lint.txt) is
empty: **0 warnings, 0 errors**.

---

## 2. Diagnosis — the four smells, with source lines

Line numbers refer to the starter code at commit `6483fe7`.

### Smell A — Duplicated logic: the same date arithmetic written twice

`src/format.js:1-10`

```js
export function hoursSince(createdAt, nowText) {
  const then = new Date(createdAt);
  const now = new Date(nowText);
  if (Number.isNaN(then.getTime()) || Number.isNaN(now.getTime())) {
    return Number.NaN;
  }
  return Math.max(0, Math.floor((now.getTime() - then.getTime()) / 3600000));
}
```

`src/week.js:6-13`

```js
  const a = new Date(createdAt);
  const b = new Date(nowText);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
    return false;
  }
  return (b.getTime() - a.getTime()) / 3600000 >= 24;
```

Both parse two timestamps, guard against an unparsable date, and divide the
millisecond difference by `3600000`. ESLint flagged the duplicated literal in
both files (`format.js:9:68`, `week.js:13:40`). Two copies of one rule is two
places to fix when it changes, and nothing keeps them in step.

### Smell B — Long function: `buildMaintenanceReport` does four jobs

`src/report.js:28-118` — 81 lines, 44 statements, cyclomatic complexity 17,
against limits of 40 / 18 / 6. In one loop and one trailing block it:

1. counted requests per status (`src/report.js:48-59`, a six-branch chain);
2. decided each request's priority band (`src/report.js:65-74`);
3. sorted the collected rows (`src/report.js:86-94`);
4. rendered the header and detail lines into a string (`src/report.js:96-115`).

No step could be read, tested or changed without reading the other three.

### Smell C — Hard-coded policy values scattered across three files

| Value | Where | What it actually means |
| --- | --- | --- |
| `72` | `src/report.js:68` | hours after which any request is high priority |
| `24` | `src/report.js:70` | hours after which a request is at least medium |
| `3`, `2`, `1` | `src/report.js:79` | priority sort ranks |
| `statusRank` table | `src/report.js:4-10` | status tie-break order |
| five-branch `statusLabel` | `src/report.js:12-26` | display labels |
| `24` | `src/week.js:13` | hours after which a request is overdue |
| `3600000` | `src/format.js:9`, `src/week.js:13` | milliseconds per hour |

Changing a business rule meant finding every literal that encoded it, in
files whose names give no hint that policy lives there. The two `24`s mean
different things that happen to be equal today, so a change to one would be
easy to apply wrongly to the other.

### Smell D — Unclear names

| Name | Where | What it holds |
| --- | --- | --- |
| `d` | `src/report.js:33` | the list of report rows |
| `n` | `src/report.js:34` | the total request count |
| `x` | `src/report.js:65` | the priority band being decided |
| `st` | `src/report.js:12` | a status string |
| `a`, `b` | `src/week.js:6-7` | the created and current timestamps |

Plus the unnamed priority rule itself at `src/report.js:66-74`: a four-branch
`if`/`else` chain whose conditions had to be re-read to see which band each
one produced.

---

## 3. Refactors

One structural change per commit; `npm test` and a CLI diff after each.

### RF-01 — Extract the duplicated date arithmetic (`4c3d5ba`)

**Change.** New `src/time.js` owns the single `hoursSince` helper and a named
`MS_PER_HOUR` constant. `src/week.js` now calls it and compares the result
with its threshold; `src/format.js` is left with presentation only
(`formatAge`).

```js
// src/week.js, after
export function isOverdueFor(createdAt, nowText, status) {
  if (status === STATUS.DONE) {
    return false;
  }
  // NaN (unparsable timestamp) compares false, so bad dates are not overdue.
  return hoursSince(createdAt, nowText) >= OVERDUE_AFTER_HOURS;
}
```

**Why this is behaviour-preserving.** `hoursSince` floors and clamps its
result, the old inline version did neither:

- `Math.floor(h) >= 24` and `h >= 24` agree for every real `h`, because the
  threshold is an integer.
- The clamp at `0` only affects timestamps in the future, which were not
  overdue under either version.
- `NaN >= 24` is `false`, which is exactly what the old explicit
  `return false` produced for an unparsable date.

**Benefit.** The rule for "how old is this request" exists once. The two
callers can no longer drift apart, and `format.js` has one responsibility.

### RF-02 — Split `buildMaintenanceReport` into named steps (`1080b63`)

**Change.** The four jobs became four named units, with the exported function
reduced to the pipeline that chains them:

| Function | Responsibility |
| --- | --- |
| `priorityFor` | the priority band for one request |
| `analyzeRequest` | parse and validate the age, build one report entry |
| `summarize` | counts per status plus the overdue total |
| `compareEntries` → `byUrgency` | the sort order |
| `formatSummary` → `formatSummaryLines` | the header block |
| `formatEntry` → `formatRequestLine` | one detail line |

The six-branch counting chain disappeared: the header labels were already
exactly what `statusLabel` produced, so one list (`STATUS_ORDER`) now drives
header order, which statuses are counted, and the sort tie-break.

**Why this is behaviour-preserving.**

- Sorting copies the array (`[...entries].sort(...)`) instead of mutating it;
  the summary does not depend on order, so every count is unchanged.
- An invalid date still throws on the *first* offending request: the analyze
  pass walks the input in order, and nothing observable happens before it.
- `lines.join("\n").trimEnd()` reproduces the old
  `reportText += ... ; return reportText.trimEnd()` exactly, trailing
  whitespace handling included.

**Benefit.** Three ESLint warnings cleared at once
(`max-lines-per-function`, `max-statements`, `complexity`: 9 warnings → 3).
Each step is now separately readable and separately testable, and the
pipeline in `buildMaintenanceReport` states the algorithm in five lines.

### RF-03 — Move thresholds, ranks and labels into `src/policy.js` (`8955bff`)

**Change.** A new `src/policy.js` owns every tunable value behind a name that
says what it means:

```js
export const HIGH_PRIORITY_AFTER_HOURS = 72;
export const MEDIUM_PRIORITY_AFTER_HOURS = 24;
export const OVERDUE_AFTER_HOURS = 24;

export const PRIORITY_RANK = Object.freeze({ HIGH: 3, MEDIUM: 2, LOW: 1 });
export const STATUS_ORDER = Object.freeze([...]);
export const STATUS_RANK = Object.freeze(
  Object.fromEntries(STATUS_ORDER.map((status, index) => [status, index + 1])),
);
export const STATUS_LABELS = Object.freeze({ ... });
```

`STATUS`, `IMPACT` and `PRIORITY` hold the string values that were previously
typed out at each comparison. `STATUS_RANK` is *derived* from `STATUS_ORDER`,
so header order, counted statuses and sort tie-break cannot disagree.
`priorityRank` reads `PRIORITY_RANK[priority]` instead of a nested ternary.

**Why this is behaviour-preserving.** `statusLabel` is now a frozen table
lookup guarded by `Object.hasOwn`, which keeps the old `"Open"` fallback for
unknown statuses while refusing to return inherited properties such as
`constructor` — strictly safer, identical for every real status.
`STATUS_RANK` derives to `{open: 1, "in-progress": 2, blocked: 3, review: 4,
done: 5}`, the original table.

**Benefit.** The remaining 3 warnings cleared: **0 lint warnings.** The two
`24`s are now two separately named rules that happen to share a value, so
changing the overdue window no longer risks silently changing the priority
window. A policy change is a one-file edit that never touches reporting logic.

### RF-04 — Name things after the domain, and name the branches (`3b97da0`)

**Change.** Every placeholder name was replaced:

| Before | After |
| --- | --- |
| `d` | `analyzedRequests` / `mostUrgentFirst` (unsorted vs sorted) |
| `n` | `summary.totalCount` |
| `x` | the return value of `priorityFor(...)` |
| `age` | `ageHours` |
| `item` | `request` |
| `st`, `a`, `b` | `status`, `createdDate`, `nowDate` (renamed in RF-01/RF-03, when that code moved) |
| ad-hoc counters | `countByStatus`, `overdueCount` |

and the four-branch priority chain became two named predicates:

```js
function isHighPriority(request, ageHours) {
  return request.impact === IMPACT.HIGH || ageHours >= HIGH_PRIORITY_AFTER_HOURS;
}

function isMediumPriority(request, ageHours) {
  return request.impact === IMPACT.MEDIUM || ageHours >= MEDIUM_PRIORITY_AFTER_HOURS;
}

function priorityFor(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITY.HIGH;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITY.MEDIUM;
  }
  return PRIORITY.LOW;
}
```

**Why this is behaviour-preserving.** The original chain's first two branches
(`impact === "high"` and `age >= 72`) both produced `HIGH`, so they are one
disjunction; the third branch was already a disjunction. The predicates are
those two disjunctions given names, evaluated in the same order, so the band
chosen for any input is identical.

**Benefit.** `priorityFor` now reads as the three-band rule it is, and the
conditions carry their meaning at the call site. The two literal strings the
layout depends on are named as well (`SUMMARY_SEPARATOR`, `COLUMN_SEPARATOR`).

---

## 4. Verification

Run after the last refactor — full output in
[`evidence/after-lint.txt`](evidence/after-lint.txt),
[`evidence/after-test.txt`](evidence/after-test.txt),
[`evidence/after-cli.txt`](evidence/after-cli.txt).

```
$ npm run lint
(no warnings, no errors)

$ npm test
✔ the sample report keeps its current text
✔ a high-impact request is high priority even when it is new
✔ done requests do not count as overdue
✔ an invalid date identifies the request
ℹ tests 4   ℹ pass 4   ℹ fail 0

$ diff <(tail -n +4 evidence/before-cli.txt) <(tail -n +4 evidence/after-cli.txt)
(no output: the two reports are byte-identical)
```

No test was added, changed or deleted, and no expected string was touched —
the starter test suite is the behaviour contract this refactor had to keep.

## 5. Module layout after the refactor

| File | Responsibility |
| --- | --- |
| `src/policy.js` | thresholds, ranks, labels, domain string values |
| `src/time.js` | the one date-arithmetic helper and `MS_PER_HOUR` |
| `src/format.js` | presentation of a single value (`formatAge`) |
| `src/week.js` | the overdue rule |
| `src/report.js` | analyse → summarise → sort → format pipeline |
| `src/cli.js` | argument parsing and I/O (unchanged) |
