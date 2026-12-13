export const MS_PER_HOUR = 3600000;

/**
 * Whole hours between `createdAt` and `nowText`, never negative.
 * Returns NaN when either timestamp cannot be parsed.
 */
export function hoursSince(createdAt, nowText) {
  const createdDate = new Date(createdAt);
  const nowDate = new Date(nowText);

  if (Number.isNaN(createdDate.getTime()) || Number.isNaN(nowDate.getTime())) {
    return Number.NaN;
  }

  const elapsedMs = nowDate.getTime() - createdDate.getTime();
  return Math.max(0, Math.floor(elapsedMs / MS_PER_HOUR));
}
