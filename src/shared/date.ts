export function utcDateKey(at: Date = new Date()): string {
  const year = at.getUTCFullYear();
  const month = String(at.getUTCMonth() + 1).padStart(2, '0');
  const day = String(at.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    return null;
  }
  const date = new Date(`${key}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || utcDateKey(date) !== key) {
    return null;
  }
  return date;
}

export function shiftDateKey(key: string, days: number): string {
  const date = parseDateKey(key);
  if (!date) {
    throw new Error(`invalid date key: ${key}`);
  }
  date.setUTCDate(date.getUTCDate() + days);
  return utcDateKey(date);
}

export function formatDisplayDate(key: string): string {
  const date = parseDateKey(key);
  if (!date) {
    return key;
  }
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function isValidDateKey(key: string): boolean {
  return parseDateKey(key) !== null;
}
