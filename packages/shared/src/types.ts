// ── Employee & Schedule ──

export interface TimeRange {
  start: string; // "09:00"
  end: string;   // "17:00"
}

export interface WeeklySchedule {
  monday: TimeRange | null;
  tuesday: TimeRange | null;
  wednesday: TimeRange | null;
  thursday: TimeRange | null;
  friday: TimeRange | null;
  saturday: TimeRange | null;
  sunday: TimeRange | null;
}

export interface SpriteConfig {
  bodyType: number;
  skinTone: string;      // hex color
  hairStyle: number;
  hairColor: string;     // hex color
  shirtColor: string;    // hex color
  accessory: number | null;
}

export interface Employee {
  id: string;
  name: string;
  title: string;
  timezone: string;        // IANA e.g. "America/New_York"
  schedule: WeeklySchedule;
  spriteConfig: SpriteConfig;
  assignedRoom: string;    // room id from map
  assignedDesk: string;    // desk object id from map
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CreateEmployeeInput = Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateEmployeeInput = Partial<CreateEmployeeInput>;

// ── Simulation State ──

export type AnimationName =
  | 'idle-down' | 'idle-up' | 'idle-left' | 'idle-right'
  | 'walk-down' | 'walk-up' | 'walk-left' | 'walk-right'
  | 'sit-work' | 'sit-idle' | 'coffee';

export type BehaviorName =
  | 'arriving' | 'walking-to-desk' | 'working' | 'break'
  | 'walking-to-break' | 'wandering' | 'leaving' | 'gone';

export interface Position {
  x: number;
  y: number;
}

export interface CharacterState {
  employeeId: string;
  present: boolean;
  position: Position;
  targetPosition: Position | null;
  path: Position[];
  currentAnimation: AnimationName;
  currentBehavior: BehaviorName;
  stateTimer: number; // ticks remaining in current behavior
}

export interface OfficeState {
  tick: number;
  characters: Record<string, CharacterState>;
}

// ── Map Types ──

export interface RoomZone {
  id: string;
  name: string;
  bounds: { x: number; y: number; width: number; height: number };
  theme: string;
}

// ── Socket Events ──

export interface ServerToClientEvents {
  'office:snapshot': (state: OfficeState) => void;
  'office:update': (characters: Record<string, CharacterState>) => void;
}

export interface ClientToServerEvents {
  'office:requestSnapshot': () => void;
}
