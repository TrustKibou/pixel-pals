import { v4 as uuid } from 'uuid';
import db from './connection.js';
import { DEFAULT_SCHEDULE, DEFAULT_SPRITE_CONFIG } from '@pixel-pals/shared';

const SEED_EMPLOYEES = [
  {
    name: 'Alex Johnson',
    title: 'Senior Developer',
    timezone: 'America/New_York',
    assignedRoom: 'main-office',
    assignedDesk: 'desk-1',
    spriteConfig: { ...DEFAULT_SPRITE_CONFIG, shirtColor: '#4a90d9' },
  },
  {
    name: 'Maria Popescu',
    title: 'Frontend Developer',
    timezone: 'Europe/Chisinau', // Moldova
    assignedRoom: 'mountain-room',
    assignedDesk: 'desk-m1',
    spriteConfig: { ...DEFAULT_SPRITE_CONFIG, hairStyle: 1, shirtColor: '#d94a7a' },
  },
  {
    name: 'Stefan Dimitrov',
    title: 'Backend Developer',
    timezone: 'Europe/Skopje', // Macedonia
    assignedRoom: 'mountain-room',
    assignedDesk: 'desk-m2',
    spriteConfig: { ...DEFAULT_SPRITE_CONFIG, hairColor: '#1a1a1a', shirtColor: '#4ad98a' },
  },
];

export function seedDatabase(): void {
  const existing = db.prepare('SELECT COUNT(*) as count FROM employees').get() as { count: number };
  if (existing.count > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  const insert = db.prepare(`
    INSERT INTO employees (id, name, title, timezone, schedule, sprite_config, assigned_room, assigned_desk, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const tx = db.transaction(() => {
    for (const emp of SEED_EMPLOYEES) {
      insert.run(
        uuid(),
        emp.name,
        emp.title,
        emp.timezone,
        JSON.stringify(DEFAULT_SCHEDULE),
        JSON.stringify(emp.spriteConfig),
        emp.assignedRoom,
        emp.assignedDesk,
      );
    }
  });

  tx();
  console.log(`Seeded ${SEED_EMPLOYEES.length} employees.`);
}
