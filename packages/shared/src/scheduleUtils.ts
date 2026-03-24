import type { WeeklySchedule, TimeRange } from './types.js';
import { DAYS_OF_WEEK } from './constants.js';

/**
 * Parse a time string "HH:MM" into total minutes since midnight.
 */
export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Get the schedule entry for a given day name.
 */
export function getScheduleForDay(
  schedule: WeeklySchedule,
  dayName: string
): TimeRange | null {
  const key = dayName.toLowerCase() as keyof WeeklySchedule;
  return schedule[key] ?? null;
}

/**
 * Check if a given time (in minutes since midnight) falls within a time range.
 */
export function isWithinTimeRange(
  currentMinutes: number,
  range: TimeRange
): boolean {
  const start = parseTimeToMinutes(range.start);
  const end = parseTimeToMinutes(range.end);
  return currentMinutes >= start && currentMinutes < end;
}
