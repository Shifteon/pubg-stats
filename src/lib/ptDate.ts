const PT_TIMEZONE = "America/Los_Angeles";

const ptDatePartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: PT_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const ptOffsetFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PT_TIMEZONE,
  timeZoneName: "longOffset",
});

const ptDisplayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PT_TIMEZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
});

const ptMonthFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PT_TIMEZONE,
  month: "long",
  year: "numeric",
});

const ptShortRangeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PT_TIMEZONE,
  month: "short",
  day: "numeric",
});

/**
 * Formats a Date as "YYYY-MM-DD" in America/Los_Angeles (PT).
 */
export function toPtDateString(date: Date): string {
  return ptDatePartsFormatter.format(date);
}

/**
 * Returns the UTC offset string (e.g. "-08:00" or "-07:00") for a PT calendar date.
 */
function getPtOffsetForDateStr(dateStr: string): string {
  const probe = new Date(`${dateStr}T12:00:00Z`);
  const parts = ptOffsetFormatter.formatToParts(probe);
  const tzPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT-08:00";
  const match = tzPart.match(/GMT([+-]\d{2}:\d{2})/);
  return match ? match[1] : "-08:00";
}

/**
 * Converts a PT "YYYY-MM-DD" date string to the UTC Date representing 00:00:00.000 PT.
 */
export function ptStartOfDay(dateStr: string): Date {
  const offset = getPtOffsetForDateStr(dateStr);
  return new Date(`${dateStr}T00:00:00.000${offset}`);
}

/**
 * Converts a PT "YYYY-MM-DD" date string to the UTC Date representing 23:59:59.999 PT.
 */
export function ptEndOfDay(dateStr: string): Date {
  const offset = getPtOffsetForDateStr(dateStr);
  return new Date(`${dateStr}T23:59:59.999${offset}`);
}

/**
 * Adds `days` to a "YYYY-MM-DD" calendar string (pure calendar arithmetic).
 */
export function addCalendarDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

/**
 * Returns Sunday..Saturday "YYYY-MM-DD" bounds for the week containing `dateStr`.
 */
export function getPtWeekBounds(dateStr: string): { startStr: string; endStr: string } {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = utc.getUTCDay(); // 0 = Sunday
  const startStr = addCalendarDays(dateStr, -dayOfWeek);
  const endStr = addCalendarDays(startStr, 6);
  return { startStr, endStr };
}

/**
 * Returns 1st..last day "YYYY-MM-DD" bounds for the month containing `dateStr`.
 */
export function getPtMonthBounds(dateStr: string): { startStr: string; endStr: string } {
  const [y, m] = dateStr.split("-").map(Number);
  const startStr = `${y}-${String(m).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const endStr = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { startStr, endStr };
}

export function formatPtSessionLabel(dateStr: string): string {
  return ptDisplayFormatter.format(new Date(`${dateStr}T12:00:00Z`));
}

export function formatPtWeekLabel(startStr: string, endStr: string): string {
  const start = ptShortRangeFormatter.format(new Date(`${startStr}T12:00:00Z`));
  const end = ptShortRangeFormatter.format(new Date(`${endStr}T12:00:00Z`));
  return `${start} – ${end}`;
}

export function formatPtMonthLabel(startStr: string): string {
  return ptMonthFormatter.format(new Date(`${startStr}T12:00:00Z`));
}
