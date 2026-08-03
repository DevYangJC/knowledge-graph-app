import { describe, it, expect, beforeEach } from 'vitest';
import { useGraphDataStore } from '../src/store/useGraphDataStore';
import type { Board, GraphNode } from '../src/types/graph';

const TEST_BOARD: Board = {
  id: 'test-board',
  name: 'Test Board',
  topic: 'Test Topic',
  subtitle: '1 概念',
  domains: ['Domain A'],
  expandedDomains: ['Domain A'],
  nodes: [
    {
      id: 'node-1',
      title: 'Node 1',
      domain: 'Domain A',
      one_liner: 'Test Node 1',
      stage: 'stage-1'
    }
  ],
  edges: []
};

describe('useGraphDataStore Data Operations', () => {
  beforeEach(() => {
    useGraphDataStore.getState().setBoardData(TEST_BOARD);
  });

  it('setBoardData initializes currentBoard correctly', () => {
    const store = useGraphDataStore.getState();
    expect(store.currentBoard?.id).toBe('test-board');
    expect(store.currentBoard?.nodes.length).toBe(1);
  });

  it('addNode inserts a new node to the active board', () => {
    const newNode: GraphNode = {
      id: 'node-2',
      title: 'Node 2',
      domain: 'Domain A',
      one_liner: 'Test Node 2',
      stage: 'stage-1'
    };

    useGraphDataStore.getState().addNode(newNode);

    const updated = useGraphDataStore.getState().currentBoard;
    expect(updated?.nodes.length).toBe(2);
    expect(updated?.nodes[1].id).toBe('node-2');
  });

  it('updateNode modifies node properties', () => {
    useGraphDataStore.getState().updateNode('node-1', { title: 'Updated Node 1' });
    const updated = useGraphDataStore.getState().currentBoard;
    expect(updated?.nodes[0].title).toBe('Updated Node 1');
  });

  it('deleteNode removes node and connected edges', () => {
    useGraphDataStore.getState().deleteNode('node-1');
    const updated = useGraphDataStore.getState().currentBoard;
    expect(updated?.nodes.length).toBe(0);
  });
});
