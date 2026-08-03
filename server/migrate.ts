import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, saveBoard, getAllBoardSummaries } from './db.js';
import type { Board } from '../src/types/graph.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BOARDS_JSON_PATH = path.join(__dirname, 'data', 'boards.json');
const BOARDS_BAK_PATH = path.join(__dirname, 'data', 'boards.json.bak');

export function runMigrationIfNeeded() {
  if (!fs.existsSync(BOARDS_JSON_PATH)) {
    return;
  }

  console.log('[Migration] Found legacy server/data/boards.json. Starting migration to SQLite database...');

  try {
    const rawData = fs.readFileSync(BOARDS_JSON_PATH, 'utf-8');
    const store: Record<string, Board> = JSON.parse(rawData);

    let count = 0;
    for (const boardId of Object.keys(store)) {
      const board = store[boardId];
      if (board && board.id) {
        saveBoard(board);
        count++;
      }
    }

    console.log(`[Migration] Successfully migrated ${count} board(s) into SQLite database.`);

    // Rename legacy JSON file to .bak to avoid re-migration
    fs.renameSync(BOARDS_JSON_PATH, BOARDS_BAK_PATH);
    console.log(`[Migration] Legacy boards.json renamed to boards.json.bak.`);
  } catch (err) {
    console.error('[Migration] Failed to migrate legacy boards.json:', err);
  }
}
