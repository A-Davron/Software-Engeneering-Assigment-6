import { OVERDUE_AFTER_HOURS, STATUS } from "./policy.js";
import { hoursSince } from "./time.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === STATUS.DONE) {
    return false;
  }

  // NaN (unparsable timestamp) compares false, so bad dates are not overdue.
  return hoursSince(createdAt, nowText) >= OVERDUE_AFTER_HOURS;
}
