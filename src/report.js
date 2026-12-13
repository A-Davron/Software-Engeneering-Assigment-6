import { formatAge } from "./format.js";
import { hoursSince } from "./time.js";
import { isOverdueFor } from "./week.js";

const statusOrder = ["open", "in-progress", "blocked", "review", "done"];

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
}

function priorityFor(item, age) {
  let x;
  if (item.impact === "high") {
    x = "HIGH";
  } else if (age >= 72) {
    x = "HIGH";
  } else if (item.impact === "medium" || age >= 24) {
    x = "MEDIUM";
  } else {
    x = "LOW";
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
    priorityRank: priority === "HIGH" ? 3 : priority === "MEDIUM" ? 2 : 1,
    age,
    status: item.status,
    title: item.title,
    isOverdue: isOverdueFor(item.createdAt, nowText, item.status),
  };
}

function summarize(entries) {
  const byStatus = new Map(statusOrder.map((status) => [status, 0]));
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
  return statusRank[left.status] - statusRank[right.status];
}

function formatSummary(summary) {
  const lines = ["MAINTENANCE REPORT", `Total: ${summary.total}`];

  for (const status of statusOrder) {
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
