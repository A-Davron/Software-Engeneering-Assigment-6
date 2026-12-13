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

const SUMMARY_SEPARATOR = "--";
const COLUMN_SEPARATOR = " | ";

function isHighPriority(request, ageHours) {
  return (
    request.impact === IMPACT.HIGH || ageHours >= HIGH_PRIORITY_AFTER_HOURS
  );
}

function isMediumPriority(request, ageHours) {
  return (
    request.impact === IMPACT.MEDIUM || ageHours >= MEDIUM_PRIORITY_AFTER_HOURS
  );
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

/** One request turned into everything the report needs about it. */
function analyzeRequest(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const priority = priorityFor(request, ageHours);

  return {
    id: request.id,
    title: request.title,
    status: request.status,
    ageHours,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    isOverdue: isOverdueFor(request.createdAt, nowText, request.status),
  };
}

function summarize(analyzedRequests) {
  const countByStatus = new Map(STATUS_ORDER.map((status) => [status, 0]));
  let overdueCount = 0;

  for (const analyzed of analyzedRequests) {
    if (countByStatus.has(analyzed.status)) {
      countByStatus.set(
        analyzed.status,
        countByStatus.get(analyzed.status) + 1,
      );
    }
    if (analyzed.isOverdue) {
      overdueCount += 1;
    }
  }

  return {
    totalCount: analyzedRequests.length,
    countByStatus,
    overdueCount,
  };
}

/** Most urgent first: priority, then oldest, then the status order. */
function byUrgency(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.ageHours !== right.ageHours) {
    return right.ageHours - left.ageHours;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function formatSummaryLines(summary) {
  const lines = ["MAINTENANCE REPORT", `Total: ${summary.totalCount}`];

  for (const status of STATUS_ORDER) {
    lines.push(`${statusLabel(status)}: ${summary.countByStatus.get(status)}`);
  }

  lines.push(`Overdue: ${summary.overdueCount}`, SUMMARY_SEPARATOR);
  return lines;
}

function formatRequestLine(analyzed) {
  return [
    analyzed.id,
    analyzed.priority,
    statusLabel(analyzed.status),
    formatAge(analyzed.ageHours),
    analyzed.title,
  ].join(COLUMN_SEPARATOR);
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const analyzedRequests = requests.map((request) =>
    analyzeRequest(request, nowText),
  );
  const mostUrgentFirst = [...analyzedRequests].sort(byUrgency);

  const lines = [
    ...formatSummaryLines(summarize(analyzedRequests)),
    ...mostUrgentFirst.map(formatRequestLine),
  ];

  return lines.join("\n").trimEnd();
}
