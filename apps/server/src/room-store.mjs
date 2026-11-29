import { DatabaseSync } from 'node:sqlite';
import { dirname } from 'node:path';
import { mkdirSync } from 'node:fs';

export class RoomStore {
  constructor(path) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, snapshot TEXT NOT NULL);
    `);
    this.upsert = this.db.prepare(`
      INSERT INTO rooms (code, snapshot) VALUES (?, ?)
      ON CONFLICT(code) DO UPDATE SET snapshot = excluded.snapshot
    `);
    this.remove = this.db.prepare('DELETE FROM rooms WHERE code = ?');
  }

  load() {
    return this.db.prepare('SELECT snapshot FROM rooms').all().map(({ snapshot }) => {
      const room = JSON.parse(snapshot);
      for (const member of room.members) {
        member.socketId = null;
        if (!room.state) member.ready = !!member.isBot;
      }
      return room;
    });
  }

  save(room) {
    const snapshot = {
      ...room,
      availableAt: 0,
      animation: null,
      botFailure: null,
      turnDeadline: null,
      members: room.members.map(member => ({ ...member, socketId: null })),
    };
    this.upsert.run(room.code, JSON.stringify(snapshot));
  }

  delete(code) {
    this.remove.run(code);
  }

  close() {
    this.db.close();
  }
}
