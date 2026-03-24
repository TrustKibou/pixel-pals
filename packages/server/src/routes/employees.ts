import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/connection.js';
import type { Employee, CreateEmployeeInput } from '@pixel-pals/shared';
import { DEFAULT_SCHEDULE, DEFAULT_SPRITE_CONFIG } from '@pixel-pals/shared';
import { simulation } from '../services/simulationEngine.js';

const router = Router();

// Row from DB → Employee object
function rowToEmployee(row: Record<string, unknown>): Employee {
  return {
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
}

// GET /api/employees
router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM employees WHERE is_active = 1 ORDER BY name').all();
  res.json(rows.map(r => rowToEmployee(r as Record<string, unknown>)));
});

// GET /api/employees/:id
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Employee not found' });
  res.json(rowToEmployee(row as Record<string, unknown>));
});

// POST /api/employees
router.post('/', (req, res) => {
  const input = req.body as Partial<CreateEmployeeInput>;
  const id = uuid();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO employees (id, name, title, timezone, schedule, sprite_config, assigned_room, assigned_desk, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(
    id,
    input.name ?? 'New Employee',
    input.title ?? '',
    input.timezone ?? 'America/New_York',
    JSON.stringify(input.schedule ?? DEFAULT_SCHEDULE),
    JSON.stringify(input.spriteConfig ?? DEFAULT_SPRITE_CONFIG),
    input.assignedRoom ?? 'main-office',
    input.assignedDesk ?? '',
    now,
    now,
  );

  const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
  simulation.reloadEmployee(id);
  res.status(201).json(rowToEmployee(row as Record<string, unknown>));
});

// PATCH /api/employees/:id
router.patch('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Employee not found' });

  const updates = req.body as Record<string, unknown>;
  const fields: string[] = [];
  const values: unknown[] = [];

  const fieldMap: Record<string, string> = {
    name: 'name',
    title: 'title',
    timezone: 'timezone',
    schedule: 'schedule',
    spriteConfig: 'sprite_config',
    assignedRoom: 'assigned_room',
    assignedDesk: 'assigned_desk',
    isActive: 'is_active',
  };

  for (const [key, dbCol] of Object.entries(fieldMap)) {
    if (updates[key] !== undefined) {
      fields.push(`${dbCol} = ?`);
      const val = updates[key];
      if (key === 'schedule' || key === 'spriteConfig') {
        values.push(JSON.stringify(val));
      } else if (key === 'isActive') {
        values.push(val ? 1 : 0);
      } else {
        values.push(val);
      }
    }
  }

  if (fields.length === 0) return res.status(400).json({ error: 'No fields to update' });

  fields.push('updated_at = ?');
  values.push(new Date().toISOString());
  values.push(req.params.id);

  db.prepare(`UPDATE employees SET ${fields.join(', ')} WHERE id = ?`).run(...values);

  const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id);
  simulation.reloadEmployee(req.params.id);
  res.json(rowToEmployee(row as Record<string, unknown>));
});

// DELETE /api/employees/:id (soft delete)
router.delete('/:id', (req, res) => {
  const result = db.prepare('UPDATE employees SET is_active = 0, updated_at = ? WHERE id = ?')
    .run(new Date().toISOString(), req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Employee not found' });
  simulation.reloadEmployee(req.params.id);
  res.status(204).send();
});

export default router;
