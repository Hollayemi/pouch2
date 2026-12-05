/**
 * Africa/Lagos is UTC+1 all year with no daylight saving, so conversions are done by hand.
 * This keeps results identical on every device and JS engine, whatever the phone's own timezone is.
 */

const HOUR = 3_600_000;
const OFFSET = HOUR;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function lagosParts(ms: number) {
  const date = new Date(ms + OFFSET);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    weekday: date.getUTCDay(),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

export function lagosDateKey(ms: number) {
  const { year, month, day } = lagosParts(ms);
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function dateKeyParts(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day };
}

export function addDaysToKey(key: string, days: number) {
  const { year, month, day } = dateKeyParts(key);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function weekdayOfKey(key: string) {
  const { year, month, day } = dateKeyParts(key);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export const isWeekendKey = (key: string) => {
  const weekday = weekdayOfKey(key);
  return weekday === 0 || weekday === 6;
};

/** Next Monday to Friday date on or after `key`. */
export function nextWeekdayKey(key: string) {
  let current = key;
  while (isWeekendKey(current)) current = addDaysToKey(current, 1);
  return current;
}

/** The UTC instant of a Lagos wall-clock date and time. */
export function lagosToMs(dateKey: string, time: string) {
  const { year, month, day } = dateKeyParts(dateKey);
  const [hour, minute] = time.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hour, minute) - OFFSET;
}

export const lagosToIso = (dateKey: string, time: string) => new Date(lagosToMs(dateKey, time)).toISOString();

export function formatKeyShort(key: string) {
  const { month, day } = dateKeyParts(key);
  return `${DAYS[weekdayOfKey(key)]}, ${day} ${MONTHS[month - 1]}`;
}

export function formatKeyLong(key: string) {
  const { year, month, day } = dateKeyParts(key);
  return `${DAYS[weekdayOfKey(key)]}, ${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatTimeKey12(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function formatLagosTime(ms: number) {
  const { hour, minute } = lagosParts(ms);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "Today", "Tomorrow", "Yesterday" or "Tue, 1 Dec", all in Lagos days. */
export function formatLagosDay(ms: number, now: number) {
  const key = lagosDateKey(ms);
  const today = lagosDateKey(now);
  if (key === today) return 'Today';
  if (key === addDaysToKey(today, 1)) return 'Tomorrow';
  if (key === addDaysToKey(today, -1)) return 'Yesterday';
  return formatKeyShort(key);
}

export const formatLagosDateTime = (ms: number, now: number) => `${formatLagosDay(ms, now)}, ${formatLagosTime(ms)}`;

export function formatLagosFull(ms: number) {
  const key = lagosDateKey(ms);
  const { year } = dateKeyParts(key);
  return `${formatKeyShort(key)} ${year}, ${formatLagosTime(ms)}`;
}
