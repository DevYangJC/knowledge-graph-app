import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import type { Board, BoardSummary, GraphNode, CustomEdge } from '../src/types/graph.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'knowledge_graph.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS boards (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    topic TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    domains TEXT NOT NULL,
    expanded_domains TEXT NOT NULL,
    pinned_positions TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    board_id TEXT NOT NULL,
    title TEXT,
    domain TEXT NOT NULL,
    parent_id TEXT,
    one_liner TEXT NOT NULL,
    stage TEXT NOT NULL,
    sources TEXT,
    icon_name TEXT,
    links TEXT,
    pinned_x REAL,
    pinned_y REAL,
    FOREIGN KEY(board_id) REFERENCES boards(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS edges (
    id TEXT PRIMARY KEY,
    board_id TEXT NOT NULL,
    from_node_id TEXT NOT NULL,
    to_node_id TEXT NOT NULL,
    relation_type TEXT NOT NULL,
    label TEXT,
    FOREIGN KEY(board_id) REFERENCES boards(id) ON DELETE CASCADE
  );
`);

// Try adding pinned_positions column if database was created prior to column addition
try {
  db.exec(`ALTER TABLE boards ADD COLUMN pinned_positions TEXT`);
} catch {
  // Column already exists, ignore
}

export function getAllBoardSummaries(): BoardSummary[] {
  const stmt = db.prepare(`
    SELECT b.id, b.name, b.topic, b.subtitle, b.updated_at as updatedAt,
           COUNT(n.id) as nodeCount
    FROM boards b
    LEFT JOIN nodes n ON b.id = n.board_id
    GROUP BY b.id
    ORDER BY b.updated_at DESC
  `);
  return stmt.all() as BoardSummary[];
}

export function getBoardById(id: string): Board | null {
  const boardRow = db.prepare(`SELECT * FROM boards WHERE id = ?`).get(id) as any;
  if (!boardRow) return null;

  const nodeRows = db.prepare(`SELECT * FROM nodes WHERE board_id = ?`).all(id) as any[];
  const edgeRows = db.prepare(`SELECT * FROM edges WHERE board_id = ?`).all(id) as any[];

  const boardPinned = boardRow.pinned_positions ? JSON.parse(boardRow.pinned_positions) : {};
  const pinnedPositions: Record<string, { x: number; y: number }> = {
    ...boardPinned
  };

  const nodes: GraphNode[] = nodeRows.map((r) => {
    const node: GraphNode = {
      id: r.id,
      title: r.title || undefined,
      domain: r.domain,
      parentId: r.parent_id || undefined,
      one_liner: r.one_liner,
      stage: r.stage,
      sources: r.sources ? JSON.parse(r.sources) : undefined,
      iconName: r.icon_name || undefined,
      links: r.links ? JSON.parse(r.links) : undefined
    };

    if (r.pinned_x !== null && r.pinned_y !== null && r.pinned_x !== undefined && r.pinned_y !== undefined) {
      node.pinnedPos = { x: r.pinned_x, y: r.pinned_y };
      pinnedPositions[r.id] = { x: r.pinned_x, y: r.pinned_y };
    }
    return node;
  });

  const edges: CustomEdge[] = edgeRows.map((r) => ({
    id: r.id,
    fromNodeId: r.from_node_id,
    toNodeId: r.to_node_id,
    relationType: r.relation_type,
    label: r.label || undefined
  }));

  return {
    id: boardRow.id,
    name: boardRow.name,
    topic: boardRow.topic,
    subtitle: boardRow.subtitle,
    domains: JSON.parse(boardRow.domains || '[]'),
    expandedDomains: JSON.parse(boardRow.expanded_domains || '[]'),
    nodes,
    edges,
    pinnedPositions,
    updatedAt: boardRow.updated_at
  };
}

export const saveBoard = db.transaction((board: Board): Board => {
  const updatedAt = board.updatedAt || new Date().toISOString();
  const insertBoard = db.prepare(`
    INSERT INTO boards (id, name, topic, subtitle, domains, expanded_domains, pinned_positions, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      topic = excluded.topic,
      subtitle = excluded.subtitle,
      domains = excluded.domains,
      expanded_domains = excluded.expanded_domains,
      pinned_positions = excluded.pinned_positions,
      updated_at = excluded.updated_at
  `);

  insertBoard.run(
    board.id,
    board.name,
    board.topic,
    board.subtitle,
    JSON.stringify(board.domains || []),
    JSON.stringify(board.expandedDomains || []),
    JSON.stringify(board.pinnedPositions || {}),
    updatedAt
  );

  // Clear existing nodes and edges for this board
  db.prepare(`DELETE FROM nodes WHERE board_id = ?`).run(board.id);
  db.prepare(`DELETE FROM edges WHERE board_id = ?`).run(board.id);

  // Insert nodes
  const insertNode = db.prepare(`
    INSERT INTO nodes (id, board_id, title, domain, parent_id, one_liner, stage, sources, icon_name, links, pinned_x, pinned_y)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const pinnedPositions = board.pinnedPositions || {};

  for (const n of board.nodes || []) {
    const pinnedX = n.pinnedPos?.x ?? pinnedPositions[n.id]?.x ?? null;
    const pinnedY = n.pinnedPos?.y ?? pinnedPositions[n.id]?.y ?? null;

    insertNode.run(
      n.id,
      board.id,
      n.title || null,
      n.domain,
      n.parentId || null,
      n.one_liner || '',
      n.stage || 'stage-1',
      n.sources ? JSON.stringify(n.sources) : null,
      n.iconName || null,
      n.links ? JSON.stringify(n.links) : null,
      pinnedX,
      pinnedY
    );
  }

  // Insert edges
  const insertEdge = db.prepare(`
    INSERT INTO edges (id, board_id, from_node_id, to_node_id, relation_type, label)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const e of board.edges || []) {
    insertEdge.run(
      e.id,
      board.id,
      e.fromNodeId,
      e.toNodeId,
      e.relationType,
      e.label || null
    );
  }

  return {
    ...board,
    updatedAt
  };
});

export const deleteBoardById = db.transaction((id: string): boolean => {
  const result = db.prepare(`DELETE FROM boards WHERE id = ?`).run(id);
  return result.changes > 0;
});
