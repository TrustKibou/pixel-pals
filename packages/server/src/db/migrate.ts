import db from './connection.js';

export function runMigrations(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      timezone TEXT NOT NULL DEFAULT 'America/New_York',
      schedule TEXT NOT NULL DEFAULT '{}',
      sprite_config TEXT NOT NULL DEFAULT '{}',
      assigned_room TEXT NOT NULL DEFAULT 'main-office',
      assigned_desk TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  console.log('Database migrations complete.');
}
