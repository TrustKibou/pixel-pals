import { DateTime } from 'luxon';
import type { Employee } from '@pixel-pals/shared';
import { getScheduleForDay, isWithinTimeRange, DAYS_OF_WEEK } from '@pixel-pals/shared';

/**
 * Check whether an employee should currently be "at work"
 * based on their configured schedule and timezone.
 */
export function isEmployeeOnDuty(employee: Employee): boolean {
  const now = DateTime.now().setZone(employee.timezone);
  if (!now.isValid) return false;

  // Luxon weekday: 1=Monday ... 7=Sunday → map to our DAYS_OF_WEEK array
  const dayIndex = now.weekday - 1;
  const dayName = DAYS_OF_WEEK[dayIndex];
  const todaySchedule = getScheduleForDay(employee.schedule, dayName);

  if (!todaySchedule) return false; // Day off

  const currentMinutes = now.hour * 60 + now.minute;
  return isWithinTimeRange(currentMinutes, todaySchedule);
}

/**
 * Get minutes until the employee's shift starts today (or -1 if already on duty or no shift today).
 */
export function minutesUntilShiftStart(employee: Employee): number {
  const now = DateTime.now().setZone(employee.timezone);
  if (!now.isValid) return -1;

  const dayIndex = now.weekday - 1;
  const dayName = DAYS_OF_WEEK[dayIndex];
  const todaySchedule = getScheduleForDay(employee.schedule, dayName);

  if (!todaySchedule) return -1;

  const currentMinutes = now.hour * 60 + now.minute;
  const [startH, startM] = todaySchedule.start.split(':').map(Number);
  const startMinutes = startH * 60 + startM;

  if (currentMinutes >= startMinutes) return -1; // Already past start
  return startMinutes - currentMinutes;
}
