import type { Server as SocketServer } from 'socket.io';
import type {
  Employee, CharacterState, OfficeState, Position,
  ServerToClientEvents, ClientToServerEvents,
} from '@pixel-pals/shared';
import { TICK_INTERVAL_MS } from '@pixel-pals/shared';
import { isEmployeeOnDuty } from './scheduleService.js';
import { tickCharacter, transitionBehavior } from '../simulation/behaviors.js';
import { PathfindingGrid } from '../simulation/pathfinding.js';
import db from '../db/connection.js';

// Hardcoded map layout for Phase 1 (single room)
// Will be replaced by Tiled JSON loading in Phase 4
const MAP_WIDTH = 20;
const MAP_HEIGHT = 15;

// 0 = walkable, 1 = blocked
function createDefaultWalkableMatrix(): number[][] {
  const matrix: number[][] = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    const row: number[] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      // Walls on edges
      if (x === 0 || x === MAP_WIDTH - 1 || y === 0 || y === MAP_HEIGHT - 1) {
        row.push(1);
      } else {
        row.push(0);
      }
    }
    matrix.push(row);
  }
  return matrix;
}

// Default desk positions within the room
const DEFAULT_DESKS: Record<string, { tileX: number; tileY: number }> = {
  'desk-1': { tileX: 3, tileY: 3 },
  'desk-2': { tileX: 6, tileY: 3 },
  'desk-3': { tileX: 9, tileY: 3 },
  'desk-4': { tileX: 12, tileY: 3 },
  'desk-5': { tileX: 3, tileY: 7 },
  'desk-6': { tileX: 6, tileY: 7 },
  'desk-7': { tileX: 9, tileY: 7 },
  'desk-8': { tileX: 12, tileY: 7 },
  'desk-9': { tileX: 3, tileY: 11 },
  'desk-10': { tileX: 6, tileY: 11 },
  'desk-m1': { tileX: 9, tileY: 11 },
  'desk-m2': { tileX: 12, tileY: 11 },
};

const ENTRANCE = { tileX: 10, tileY: 14 };
const BREAK_AREA = {
  tiles: [
    { x: 15, y: 10 }, { x: 16, y: 10 }, { x: 17, y: 10 },
    { x: 15, y: 11 }, { x: 16, y: 11 }, { x: 17, y: 11 },
    { x: 15, y: 12 }, { x: 16, y: 12 }, { x: 17, y: 12 },
  ],
};

export class SimulationEngine {
  private state: OfficeState;
  private employees: Employee[] = [];
  private grid: PathfindingGrid;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private io: SocketServer<ClientToServerEvents, ServerToClientEvents> | null = null;

  constructor() {
    this.state = { tick: 0, characters: {} };
    const walkable = createDefaultWalkableMatrix();

    // Mark desk positions as walkable (they're inside the room)
    // Mark entrance in bottom wall as walkable
    walkable[ENTRANCE.tileY]![ENTRANCE.tileX] = 0;

    this.grid = new PathfindingGrid(MAP_WIDTH, MAP_HEIGHT, walkable);
  }

  setSocketServer(io: SocketServer<ClientToServerEvents, ServerToClientEvents>): void {
    this.io = io;
  }

  /**
   * Load employees from DB and initialize character states.
   */
  loadEmployees(): void {
    const rows = db.prepare('SELECT * FROM employees WHERE is_active = 1').all() as Record<string, unknown>[];
    this.employees = rows.map(row => ({
      id: row.id as string,
      name: row.name as string,
      title: row.title as string,
      timezone: row.timezone as string,
      schedule: JSON.parse(row.schedule as string),
      spriteConfig: JSON.parse(row.sprite_config as string),
      assignedRoom: row.assigned_room as string,
      assignedDesk: row.assigned_desk as string,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    }));

    // Initialize character state for each employee
    for (const emp of this.employees) {
      if (!this.state.characters[emp.id]) {
        this.state.characters[emp.id] = {
          employeeId: emp.id,
          present: false,
          position: { x: ENTRANCE.tileX, y: ENTRANCE.tileY },
          targetPosition: null,
          path: [],
          currentAnimation: 'idle-down',
          currentBehavior: 'gone',
          stateTimer: 0,
        };
      }
    }

    console.log(`Loaded ${this.employees.length} employees into simulation.`);
  }

  /**
   * Reload a single employee (after CRUD update).
   */
  reloadEmployee(id: string): void {
    const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row || !row.is_active) {
      // Employee deleted or deactivated
      const idx = this.employees.findIndex(e => e.id === id);
      if (idx >= 0) this.employees.splice(idx, 1);
      if (this.state.characters[id]) {
        this.state.characters[id].present = false;
        this.state.characters[id].currentBehavior = 'gone';
      }
      return;
    }

    const emp: Employee = {
      id: row.id as string,
      name: row.name as string,
      title: row.title as string,
      timezone: row.timezone as string,
      schedule: JSON.parse(row.schedule as string),
      spriteConfig: JSON.parse(row.sprite_config as string),
      assignedRoom: row.assigned_room as string,
      assignedDesk: row.assigned_desk as string,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };

    const idx = this.employees.findIndex(e => e.id === id);
    if (idx >= 0) {
      this.employees[idx] = emp;
    } else {
      this.employees.push(emp);
    }

    if (!this.state.characters[id]) {
      this.state.characters[id] = {
        employeeId: id,
        present: false,
        position: { x: ENTRANCE.tileX, y: ENTRANCE.tileY },
        targetPosition: null,
        path: [],
        currentAnimation: 'idle-down',
        currentBehavior: 'gone',
        stateTimer: 0,
      };
    }
  }

  getState(): OfficeState {
    return this.state;
  }

  start(): void {
    if (this.intervalId) return;

    this.loadEmployees();

    this.intervalId = setInterval(() => {
      this.tick();
    }, TICK_INTERVAL_MS);

    console.log(`Simulation started (${TICK_INTERVAL_MS}ms per tick).`);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private tick(): void {
    this.state.tick++;
    const changed: Record<string, CharacterState> = {};

    for (const emp of this.employees) {
      const char = this.state.characters[emp.id];
      if (!char) continue;

      const deskPos = DEFAULT_DESKS[emp.assignedDesk] ?? DEFAULT_DESKS['desk-1'];
      const isOnDuty = isEmployeeOnDuty(emp);

      const didChange = tickCharacter(char, {
        isOnDuty,
        deskPos,
        entrancePos: ENTRANCE,
        breakArea: BREAK_AREA,
        findPath: (from: Position, to: Position) => this.grid.findPath(from, to),
      });

      if (didChange) {
        changed[emp.id] = { ...char };
      }
    }

    // Broadcast changes
    if (Object.keys(changed).length > 0 && this.io) {
      this.io.emit('office:update', changed);
    }
  }
}

// Singleton
export const simulation = new SimulationEngine();
