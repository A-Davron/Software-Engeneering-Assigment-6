import { hoursSince } from "./time.js";

const OVERDUE_AFTER_HOURS = 24;

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  // NaN (unparsable timestamp) compares false, so bad dates are not overdue.
  return hoursSince(createdAt, nowText) >= OVERDUE_AFTER_HOURS;
}
