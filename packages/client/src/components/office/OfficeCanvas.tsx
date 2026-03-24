import { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import { useOfficeSocket } from '../../hooks/useOfficeSocket.js';
import { useOfficeStore } from '../../stores/officeStore.js';
import { useEmployees } from '../../hooks/useEmployees.js';
import { TILE_SIZE } from '@pixel-pals/shared';

const MAP_WIDTH = 20;
const MAP_HEIGHT = 15;

// Color palette
const FLOOR_COLOR = 0x3a3a5c;
const WALL_COLOR = 0x1a1a2e;
const DESK_COLOR = 0x8b6914;
const CHAIR_COLOR = 0x4a4a6a;
const BREAK_AREA_COLOR = 0x2a4a2a;
const ENTRANCE_COLOR = 0x4a6a4a;

// Desk positions (matching server)
const DESKS = [
  { x: 3, y: 3 }, { x: 6, y: 3 }, { x: 9, y: 3 }, { x: 12, y: 3 },
  { x: 3, y: 7 }, { x: 6, y: 7 }, { x: 9, y: 7 }, { x: 12, y: 7 },
  { x: 3, y: 11 }, { x: 6, y: 11 }, { x: 9, y: 11 }, { x: 12, y: 11 },
];

const BREAK_TILES = [
  { x: 15, y: 10 }, { x: 16, y: 10 }, { x: 17, y: 10 },
  { x: 15, y: 11 }, { x: 16, y: 11 }, { x: 17, y: 11 },
  { x: 15, y: 12 }, { x: 16, y: 12 }, { x: 17, y: 12 },
];

// Sprite colors by behavior
const BEHAVIOR_COLORS: Record<string, number> = {
  'working': 0x4a90d9,
  'arriving': 0x4ad98a,
  'walking-to-desk': 0x4ad98a,
  'break': 0xd9d94a,
  'walking-to-break': 0xd9d94a,
  'wandering': 0xd9a04a,
  'leaving': 0xd94a4a,
  'gone': 0x666666,
};

function drawMap(g: Graphics): void {
  // Floor
  g.rect(TILE_SIZE, TILE_SIZE, (MAP_WIDTH - 2) * TILE_SIZE, (MAP_HEIGHT - 2) * TILE_SIZE);
  g.fill(FLOOR_COLOR);

  // Walls
  for (let x = 0; x < MAP_WIDTH; x++) {
    for (let y = 0; y < MAP_HEIGHT; y++) {
      if (x === 0 || x === MAP_WIDTH - 1 || y === 0 || y === MAP_HEIGHT - 1) {
        if (x === 10 && y === MAP_HEIGHT - 1) continue; // entrance
        g.rect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        g.fill(WALL_COLOR);
      }
    }
  }

  // Entrance
  g.rect(10 * TILE_SIZE, (MAP_HEIGHT - 1) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
  g.fill(ENTRANCE_COLOR);

  // Desks
  for (const desk of DESKS) {
    g.rect(desk.x * TILE_SIZE + 4, desk.y * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
    g.fill(DESK_COLOR);
    g.rect(desk.x * TILE_SIZE + 8, (desk.y + 1) * TILE_SIZE + 2, TILE_SIZE - 16, TILE_SIZE - 12);
    g.fill(CHAIR_COLOR);
  }

  // Break area
  for (const tile of BREAK_TILES) {
    g.rect(tile.x * TILE_SIZE, tile.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    g.fill(BREAK_AREA_COLOR);
  }

  // Break area header
  g.rect(15 * TILE_SIZE, 9 * TILE_SIZE, 3 * TILE_SIZE, TILE_SIZE);
  g.fill(0x1a3a1a);
}

export default function OfficeCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const spritesContainerRef = useRef<Container | null>(null);
  const spriteGraphicsRef = useRef<Map<string, { circle: Graphics; label: Text }>>(new Map());
  const [ready, setReady] = useState(false);
  const destroyedRef = useRef(false);

  // Connect socket
  useOfficeSocket();

  const characters = useOfficeStore((s) => s.characters);
  const { data: employees } = useEmployees();

  // Build name lookup
  const employeeNames = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    if (employees) {
      const map = new Map<string, string>();
      for (const emp of employees) {
        map.set(emp.id, emp.name);
      }
      employeeNames.current = map;
    }
  }, [employees]);

  // Initialize PixiJS
  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    destroyedRef.current = false;
    const app = new Application();

    app.init({
      background: 0x0e0e1a,
      width: MAP_WIDTH * TILE_SIZE,
      height: MAP_HEIGHT * TILE_SIZE,
      antialias: false,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    }).then(() => {
      if (destroyedRef.current) {
        app.destroy(true);
        return;
      }

      container.appendChild(app.canvas);
      appRef.current = app;

      // Draw the map
      const mapGraphics = new Graphics();
      drawMap(mapGraphics);
      app.stage.addChild(mapGraphics);

      // Room labels
      const labelStyle = new TextStyle({ fontSize: 11, fill: 0x888899 });
      const officeLabel = new Text({ text: 'Main Office', style: labelStyle });
      officeLabel.x = 4 * TILE_SIZE;
      officeLabel.y = 1 * TILE_SIZE + 4;
      app.stage.addChild(officeLabel);

      const breakLabel = new Text({ text: 'Break Room', style: labelStyle });
      breakLabel.x = 15.2 * TILE_SIZE;
      breakLabel.y = 9 * TILE_SIZE + 4;
      app.stage.addChild(breakLabel);

      // Sprites container
      const spritesContainer = new Container();
      spritesContainerRef.current = spritesContainer;
      app.stage.addChild(spritesContainer);

      setReady(true);
    }).catch((err) => {
      console.error('PixiJS init failed:', err);
    });

    return () => {
      destroyedRef.current = true;
      setReady(false);
      spriteGraphicsRef.current.clear();
      spritesContainerRef.current = null;
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
      // Remove canvas element if still present
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, []);

  // Update sprites based on character state
  useEffect(() => {
    if (!ready || !spritesContainerRef.current) return;

    const container = spritesContainerRef.current;
    const existing = spriteGraphicsRef.current;

    for (const [id, char] of Object.entries(characters)) {
      if (!char.present) {
        const sprite = existing.get(id);
        if (sprite) {
          container.removeChild(sprite.circle);
          container.removeChild(sprite.label);
          sprite.circle.destroy();
          sprite.label.destroy();
          existing.delete(id);
        }
        continue;
      }

      let sprite = existing.get(id);

      if (!sprite) {
        const circle = new Graphics();
        const name = employeeNames.current.get(id) ?? '?';
        const label = new Text({
          text: name.split(' ')[0] ?? name,
          style: new TextStyle({ fontSize: 9, fill: 0xffffff }),
        });
        label.anchor.set(0.5, 1);

        container.addChild(circle);
        container.addChild(label);
        sprite = { circle, label };
        existing.set(id, sprite);
      }

      const px = char.position.x * TILE_SIZE + TILE_SIZE / 2;
      const py = char.position.y * TILE_SIZE + TILE_SIZE / 2;
      const color = BEHAVIOR_COLORS[char.currentBehavior] ?? 0xffffff;

      sprite.circle.clear();
      sprite.circle.circle(0, 0, TILE_SIZE / 3);
      sprite.circle.fill(color);
      sprite.circle.circle(0, 0, TILE_SIZE / 3);
      sprite.circle.stroke({ width: 1, color: 0xffffff, alpha: 0.5 });
      sprite.circle.x = px;
      sprite.circle.y = py;

      sprite.label.x = px;
      sprite.label.y = py - TILE_SIZE / 3 - 2;
    }

    container.children.sort((a, b) => a.y - b.y);
  }, [characters, ready]);

  return (
    <div
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'auto',
      }}
    />
  );
}
