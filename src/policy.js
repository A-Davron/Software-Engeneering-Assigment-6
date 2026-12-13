/**
 * Every tunable maintenance-policy value lives here: the thresholds that
 * decide priority and overdue, the ranks that decide ordering, and the
 * labels shown to the reader. Changing policy means editing this file
 * only, never the reporting logic.
 */

export const STATUS = Object.freeze({
  OPEN: "open",
  IN_PROGRESS: "in-progress",
  BLOCKED: "blocked",
  REVIEW: "review",
  DONE: "done",
});

export const IMPACT = Object.freeze({
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
});

export const PRIORITY = Object.freeze({
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
});

/** A request this old counts as high priority whatever its impact. */
export const HIGH_PRIORITY_AFTER_HOURS = 72;

/** A request this old counts as at least medium priority. */
export const MEDIUM_PRIORITY_AFTER_HOURS = 24;

/** An unfinished request this old counts as overdue. */
export const OVERDUE_AFTER_HOURS = 24;

/** Higher rank sorts first. */
export const PRIORITY_RANK = Object.freeze({
  [PRIORITY.HIGH]: 3,
  [PRIORITY.MEDIUM]: 2,
  [PRIORITY.LOW]: 1,
});

/** Header order, counted statuses and tie-break order, in one list. */
export const STATUS_ORDER = Object.freeze([
  STATUS.OPEN,
  STATUS.IN_PROGRESS,
  STATUS.BLOCKED,
  STATUS.REVIEW,
  STATUS.DONE,
]);

/** Lower rank sorts first; derived from STATUS_ORDER so they cannot drift. */
export const STATUS_RANK = Object.freeze(
  Object.fromEntries(STATUS_ORDER.map((status, index) => [status, index + 1])),
);

export const STATUS_LABELS = Object.freeze({
  [STATUS.OPEN]: "Open",
  [STATUS.IN_PROGRESS]: "In progress",
  [STATUS.BLOCKED]: "Blocked",
  [STATUS.REVIEW]: "Review",
  [STATUS.DONE]: "Done",
});

/** Shown for any status the policy does not know about. */
export const DEFAULT_STATUS_LABEL = STATUS_LABELS[STATUS.OPEN];

export function statusLabel(status) {
  return Object.hasOwn(STATUS_LABELS, status)
    ? STATUS_LABELS[status]
    : DEFAULT_STATUS_LABEL;
}
