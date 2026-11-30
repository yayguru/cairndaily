import { parseDateKey } from '../../shared/date';

const GRADES = [
  'Stroll',
  'Ramble',
  'Scramble',
  'Climb',
  'Summit push',
] as const;

export function gradeName(difficulty: number): string {
  return GRADES[Math.max(0, Math.min(4, difficulty - 1))] ?? 'Ramble';
}

export function shortDate(key: string): string {
  const date = parseDateKey(key);
  if (!date) return key;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

const WORDS = [
  'No',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
];

export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}
