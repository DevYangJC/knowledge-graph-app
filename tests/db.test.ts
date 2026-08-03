import { describe, it, expect } from 'vitest';
import {
  saveBoard,
  getBoardById,
  getAllBoardSummaries,
  deleteBoardById
} from '../server/db';
import { BoardSchema } from '../src/types/graph';

describe('SQLite Database Operations & Schema Validation', () => {
  const sampleBoard = {
    id: 'vitest-board-001',
    name: 'Vitest Board',
    topic: 'Vitest Topic',
    subtitle: '1 概念 · 1 能力域',
    domains: ['测试与质量'],
    expandedDomains: ['测试与质量'],
    nodes: [
      {
        id: 'v-node-1',
        title: 'Vitest 单元测试',
        domain: '测试与质量',
        one_liner: '自动化单元测试节点',
        stage: 'stage-1'
      }
    ],
    edges: [
      {
        id: 'v-edge-1',
        fromNodeId: 'v-node-1',
        toNodeId: 'v-node-1',
        relationType: 'related' as const
      }
    ]
  };

  it('Zod BoardSchema parses and validates sample board correctly', () => {
    const parseResult = BoardSchema.safeParse(sampleBoard);
    expect(parseResult.success).toBe(true);
  });

  it('saveBoard atomically saves board, nodes, and edges into SQLite DB', () => {
    const saved = saveBoard(sampleBoard);
    expect(saved.id).toBe('vitest-board-001');

    const fetched = getBoardById('vitest-board-001');
    expect(fetched).not.toBeNull();
    expect(fetched?.name).toBe('Vitest Board');
    expect(fetched?.nodes.length).toBe(1);
    expect(fetched?.nodes[0].title).toBe('Vitest 单元测试');
  });

  it('getAllBoardSummaries retrieves summary list with correct node counts', () => {
    const summaries = getAllBoardSummaries();
    const match = summaries.find((s) => s.id === 'vitest-board-001');
    expect(match).toBeDefined();
    expect(match?.nodeCount).toBe(1);
  });

  it('deleteBoardById successfully removes board and cascaded nodes/edges', () => {
    const deleted = deleteBoardById('vitest-board-001');
    expect(deleted).toBe(true);

    const fetched = getBoardById('vitest-board-001');
    expect(fetched).toBeNull();
  });
});
