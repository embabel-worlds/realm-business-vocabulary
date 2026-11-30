/*
 * Business-day arithmetic for the vocabulary's methods. Every vocabulary date is a day,
 * YYYY-MM-DD, or a timestamp whose first ten characters are the day; nothing here reads a time.
 */

const DAY = /^(\d{4})-(\d{2})-(\d{2})/;
const MS_PER_DAY = 86_400_000;

/** The day a value names, as YYYY-MM-DD, or null when it names none. */
export function dayOf(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const match = DAY.exec(String(value).trim());
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

/** The asOf argument, or today's UTC day; an asOf that names no day is refused, not ignored. */
export function asOfDay(asOf: unknown): string {
  if (asOf === undefined || asOf === null || asOf === "") return new Date().toISOString().slice(0, 10);
  const day = dayOf(asOf);
  if (!day) throw new Error(`asOf must be a day, YYYY-MM-DD, not ${JSON.stringify(asOf)}`);
  return day;
}

/** Whole days from one day to a later one; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);
}

/** A number from a field, or null when the field holds none. */
export function amountOf(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Money to the cent, so a subtraction of two decimals does not answer 0.30000000000000004. */
export function cents(value: number): number {
  return Math.round(value * 100) / 100;
}
