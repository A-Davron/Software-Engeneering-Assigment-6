import { formatAge } from "./format.js";
import {
  HIGH_PRIORITY_AFTER_HOURS,
  IMPACT,
  MEDIUM_PRIORITY_AFTER_HOURS,
  PRIORITY,
  PRIORITY_RANK,
  STATUS_ORDER,
  STATUS_RANK,
  statusLabel,
} from "./policy.js";
import { hoursSince } from "./time.js";
import { isOverdueFor } from "./week.js";

function priorityFor(item, age) {
  let x;
  if (item.impact === IMPACT.HIGH) {
    x = PRIORITY.HIGH;
  } else if (age >= HIGH_PRIORITY_AFTER_HOURS) {
    x = PRIORITY.HIGH;
  } else if (
    item.impact === IMPACT.MEDIUM ||
    age >= MEDIUM_PRIORITY_AFTER_HOURS
  ) {
    x = PRIORITY.MEDIUM;
  } else {
    x = PRIORITY.LOW;
  }
  return x;
}

function analyzeRequest(item, nowText) {
  const age = hoursSince(item.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${item.id}`);
  }

  const priority = priorityFor(item, age);

  return {
    id: item.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    age,
    status: item.status,
    title: item.title,
    isOverdue: isOverdueFor(item.createdAt, nowText, item.status),
  };
}

function summarize(entries) {
  const byStatus = new Map(STATUS_ORDER.map((status) => [status, 0]));
  let overdue = 0;

  for (const entry of entries) {
    if (byStatus.has(entry.status)) {
      byStatus.set(entry.status, byStatus.get(entry.status) + 1);
    }
    if (entry.isOverdue) {
      overdue += 1;
    }
  }

  return { total: entries.length, byStatus, overdue };
}

function compareEntries(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function formatSummary(summary) {
  const lines = ["MAINTENANCE REPORT", `Total: ${summary.total}`];

  for (const status of STATUS_ORDER) {
    lines.push(`${statusLabel(status)}: ${summary.byStatus.get(status)}`);
  }

  lines.push(`Overdue: ${summary.overdue}`, "--");
  return lines;
}

function formatEntry(entry) {
  return [
    entry.id,
    entry.priority,
    statusLabel(entry.status),
    formatAge(entry.age),
    entry.title,
  ].join(" | ");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const entries = requests.map((item) => analyzeRequest(item, nowText));
  const ordered = [...entries].sort(compareEntries);

  const lines = [
    ...formatSummary(summarize(entries)),
    ...ordered.map(formatEntry),
  ];

  return lines.join("\n").trimEnd();
}
