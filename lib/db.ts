import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'pacman.db');
const db = new Database(dbPath);

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

export interface Score {
  id: number;
  player_name: string;
  score: number;
  created_at: string;
}

export function getHighScores(limit = 10): Score[] {
  const stmt = db.prepare('SELECT * FROM scores ORDER BY score DESC LIMIT ?');
  return stmt.all(limit) as Score[];
}

export function saveScore(playerName: string, score: number) {
  const stmt = db.prepare('INSERT INTO scores (player_name, score) VALUES (?, ?)');
  return stmt.run(playerName, score);
}

export default db;
