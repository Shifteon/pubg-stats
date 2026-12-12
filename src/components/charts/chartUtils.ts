import { PERCENTAGE_OF_DATA_TO_REMOVE } from "@/constants";

/**
 * Trims the earliest items (default 10%) so running stats have time to stabilize,
 * preserving each item's 1-based game number.
 */
export function trimUnstableStart<T>(
  data: T[],
  percent = PERCENTAGE_OF_DATA_TO_REMOVE,
): { gameNumber: number; item: T }[] {
  const startIndex = Math.ceil(data.length * percent);
  return data.slice(startIndex).map((item, index) => ({
    gameNumber: startIndex + index + 1,
    item,
  }));
}

export function getXAxisInterval(dataLength: number): number {
  if (dataLength > 100) return Math.ceil(dataLength / 10);
  if (dataLength > 80) return 20;
  if (dataLength < 20) return 1;
  return 5;
}

export function computeSeriesYDomain(
  data: Record<string, number | string>[],
  seriesKeys: string[],
  referenceY?: number,
): [number, number] | ["auto", "auto"] {
  if (!data.length || !seriesKeys.length) {
    return ["auto", "auto"];
  }

  const values: number[] = [];

  for (const row of data) {
    for (const key of seriesKeys) {
      const val = row[key];
      if (typeof val === "number" && !Number.isNaN(val)) {
        values.push(val);
      }
    }
  }

  if (referenceY !== undefined) {
    values.push(referenceY);
  }

  if (values.length === 0) {
    return ["auto", "auto"];
  }

  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    const safeMin =
      referenceY !== undefined
        ? Math.min(referenceY, min - 1)
        : Math.max(0, min - 1);
    const safeMax =
      referenceY !== undefined ? Math.max(referenceY, max + 1) : max + 1;
    return [safeMin, safeMax];
  }

  const buffer = (max - min) * 0.05;
  const newYMin =
    min < 0 || (referenceY !== undefined && referenceY < 0)
      ? min - buffer
      : Math.max(0, min - buffer);

  return [newYMin, max + buffer];
}
