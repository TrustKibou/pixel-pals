import type { CharacterState, BehaviorName, AnimationName, Position } from '@pixel-pals/shared';
import {
  TICKS_PER_SECOND,
  WORK_DURATION_MIN,
  WORK_DURATION_MAX,
  BREAK_DURATION_MIN,
  BREAK_DURATION_MAX,
  BREAK_CHANCE,
} from '@pixel-pals/shared';

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Get the animation name based on movement direction.
 */
function getWalkAnimation(from: Position, to: Position): AnimationName {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? 'walk-right' : 'walk-left';
  }
  return dy > 0 ? 'walk-down' : 'walk-up';
}

/**
 * Get idle animation facing the same direction as current walk animation.
 */
function getIdleAnimation(current: AnimationName): AnimationName {
  switch (current) {
    case 'walk-up': return 'idle-up';
    case 'walk-left': return 'idle-left';
    case 'walk-right': return 'idle-right';
    default: return 'idle-down';
  }
}

export interface DeskPosition {
  tileX: number;
  tileY: number;
}

export interface RoomEntrance {
  tileX: number;
  tileY: number;
}

export interface BreakRoomArea {
  tiles: Position[];
}

/**
 * Transition a character to a new behavior state.
 */
export function transitionBehavior(
  char: CharacterState,
  newBehavior: BehaviorName,
  opts: {
    deskPos?: DeskPosition;
    entrancePos?: RoomEntrance;
    breakArea?: BreakRoomArea;
    findPath?: (from: Position, to: Position) => Position[];
  } = {}
): void {
  char.currentBehavior = newBehavior;

  switch (newBehavior) {
    case 'arriving': {
      // Spawn at entrance
      if (opts.entrancePos) {
        char.position = { x: opts.entrancePos.tileX, y: opts.entrancePos.tileY };
      }
      char.present = true;
      char.currentAnimation = 'idle-down';
      char.stateTimer = 1; // Immediately transition to walking-to-desk
      break;
    }

    case 'walking-to-desk': {
      if (opts.deskPos && opts.findPath) {
        const target = { x: opts.deskPos.tileX, y: opts.deskPos.tileY };
        char.path = opts.findPath(char.position, target);
        char.targetPosition = target;
      }
      char.stateTimer = -1; // Controlled by path completion
      break;
    }

    case 'working': {
      char.path = [];
      char.targetPosition = null;
      char.currentAnimation = 'sit-work';
      char.stateTimer = randomInt(WORK_DURATION_MIN, WORK_DURATION_MAX);
      break;
    }

    case 'break':
    case 'walking-to-break': {
      if (opts.breakArea && opts.findPath) {
        const randomTile = opts.breakArea.tiles[Math.floor(Math.random() * opts.breakArea.tiles.length)];
        if (randomTile) {
          char.path = opts.findPath(char.position, randomTile);
          char.targetPosition = randomTile;
        }
      }
      char.currentBehavior = 'walking-to-break';
      char.stateTimer = -1; // Controlled by path completion
      break;
    }

    case 'wandering': {
      char.currentAnimation = 'idle-down';
      char.stateTimer = randomInt(BREAK_DURATION_MIN, BREAK_DURATION_MAX);
      break;
    }

    case 'leaving': {
      if (opts.entrancePos && opts.findPath) {
        const target = { x: opts.entrancePos.tileX, y: opts.entrancePos.tileY };
        char.path = opts.findPath(char.position, target);
        char.targetPosition = target;
      }
      char.stateTimer = -1; // Controlled by path completion
      break;
    }

    case 'gone': {
      char.present = false;
      char.path = [];
      char.targetPosition = null;
      char.currentAnimation = 'idle-down';
      char.stateTimer = 0;
      break;
    }
  }
}

/**
 * Process one simulation tick for a character.
 * Returns true if the character state changed.
 */
export function tickCharacter(
  char: CharacterState,
  opts: {
    isOnDuty: boolean;
    deskPos?: DeskPosition;
    entrancePos?: RoomEntrance;
    breakArea?: BreakRoomArea;
    findPath?: (from: Position, to: Position) => Position[];
  }
): boolean {
  const prevBehavior = char.currentBehavior;
  const prevPos = { ...char.position };

  // Handle duty transitions
  if (opts.isOnDuty && !char.present && char.currentBehavior === 'gone') {
    transitionBehavior(char, 'arriving', opts);
    return true;
  }

  if (!opts.isOnDuty && char.present && char.currentBehavior !== 'leaving') {
    transitionBehavior(char, 'leaving', opts);
    return true;
  }

  if (!char.present) return false;

  // Advance along path
  if (char.path.length > 0) {
    const next = char.path[0];
    char.currentAnimation = getWalkAnimation(char.position, next);
    char.position = next;
    char.path = char.path.slice(1);

    // Path completed?
    if (char.path.length === 0) {
      char.targetPosition = null;

      switch (char.currentBehavior) {
        case 'walking-to-desk':
          transitionBehavior(char, 'working', opts);
          break;
        case 'walking-to-break':
          transitionBehavior(char, 'wandering', opts);
          break;
        case 'leaving':
          transitionBehavior(char, 'gone', opts);
          break;
      }
    }
    return true;
  }

  // Decrement timer
  if (char.stateTimer > 0) {
    char.stateTimer--;

    if (char.stateTimer === 0) {
      switch (char.currentBehavior) {
        case 'arriving':
          transitionBehavior(char, 'walking-to-desk', opts);
          break;
        case 'working':
          if (Math.random() < BREAK_CHANCE) {
            transitionBehavior(char, 'break', opts);
          } else {
            // Continue working with a new timer
            char.stateTimer = randomInt(WORK_DURATION_MIN, WORK_DURATION_MAX);
          }
          break;
        case 'wandering':
          transitionBehavior(char, 'walking-to-desk', opts);
          break;
      }
      return true;
    }
  }

  return char.currentBehavior !== prevBehavior ||
    char.position.x !== prevPos.x ||
    char.position.y !== prevPos.y;
}
