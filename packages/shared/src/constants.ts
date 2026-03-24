export const TILE_SIZE = 32;
export const SPRITE_SIZE = 32;

// Simulation runs at 4 ticks per second
export const TICKS_PER_SECOND = 4;
export const TICK_INTERVAL_MS = 1000 / TICKS_PER_SECOND; // 250ms

// Behavior durations (in ticks)
export const WORK_DURATION_MIN = 30 * 60 * TICKS_PER_SECOND;  // 30 min
export const WORK_DURATION_MAX = 90 * 60 * TICKS_PER_SECOND;  // 90 min
export const BREAK_DURATION_MIN = 5 * 60 * TICKS_PER_SECOND;  // 5 min
export const BREAK_DURATION_MAX = 15 * 60 * TICKS_PER_SECOND; // 15 min
export const BREAK_CHANCE = 0.3; // 30% chance to take a break after working

// Animation frame rates (frames per second)
export const ANIM_FPS_IDLE = 2;
export const ANIM_FPS_WALK = 6;
export const ANIM_FPS_WORK = 3;

// Days of the week (matching WeeklySchedule keys)
export const DAYS_OF_WEEK = [
  'monday', 'tuesday', 'wednesday', 'thursday',
  'friday', 'saturday', 'sunday',
] as const;

// Default schedule (Mon-Fri 9-5)
export const DEFAULT_SCHEDULE = {
  monday: { start: '09:00', end: '17:00' },
  tuesday: { start: '09:00', end: '17:00' },
  wednesday: { start: '09:00', end: '17:00' },
  thursday: { start: '09:00', end: '17:00' },
  friday: { start: '09:00', end: '17:00' },
  saturday: null,
  sunday: null,
};

// Default sprite config
export const DEFAULT_SPRITE_CONFIG = {
  bodyType: 0,
  skinTone: '#f5c6a0',
  hairStyle: 0,
  hairColor: '#4a3728',
  shirtColor: '#4a90d9',
  accessory: null,
};

// Room IDs
export const ROOMS = {
  MAIN_OFFICE: 'main-office',
  MOUNTAIN_ROOM: 'mountain-room',
  BREAK_ROOM: 'break-room',
} as const;
