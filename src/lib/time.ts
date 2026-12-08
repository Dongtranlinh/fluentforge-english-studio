const BANGKOK_TZ = 'Asia/Bangkok';

const bangkokDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BANGKOK_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Returns YYYY-MM-DD in Asia/Bangkok timezone (UTC+7).
 */
export function getBangkokDateString(input: Date | string = new Date()): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) {
    return bangkokDateFormatter.format(new Date());
  }
  return bangkokDateFormatter.format(d);
}

/**
 * Adds (or subtracts) calendar days to a YYYY-MM-DD Bangkok date string.
 */
export function addDaysToBangkokDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

/**
 * Start of a Bangkok calendar day (00:00:00.000+07:00) in epoch milliseconds.
 */
export function getStartOfBangkokDayMs(dateStr = getBangkokDateString()): number {
  return new Date(`${dateStr}T00:00:00.000+07:00`).getTime();
}

/**
 * End of a Bangkok calendar day (23:59:59.999+07:00) in epoch milliseconds.
 */
export function getEndOfBangkokDayMs(dateStr = getBangkokDateString()): number {
  return new Date(`${dateStr}T23:59:59.999+07:00`).getTime();
}

/**
 * Returns Monday = 0 .. Sunday = 6 for a YYYY-MM-DD date string.
 */
export function getBangkokWeekdayIndex(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
  return (day + 6) % 7;
}

/**
 * Returns the Monday YYYY-MM-DD of the current week in Asia/Bangkok.
 */
export function getStartOfBangkokWeekDateString(todayStr = getBangkokDateString()): string {
  const weekdayIdx = getBangkokWeekdayIndex(todayStr);
  return addDaysToBangkokDate(todayStr, -weekdayIdx);
}

/**
 * Returns the YYYY-MM month key ("YYYY-MM") for a Bangkok date.
 */
export function getBangkokMonthParts(year: number, monthIndex0: number): {
  daysInMonth: number;
  firstWeekdayMon0: number;
  monthPrefix: string;
} {
  const monthStr = String(monthIndex0 + 1).padStart(2, '0');
  const firstDate = `${year}-${monthStr}-01`;
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  return {
    daysInMonth,
    firstWeekdayMon0: getBangkokWeekdayIndex(firstDate),
    monthPrefix: `${year}-${monthStr}`,
  };
}
