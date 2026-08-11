import { describe, it, expect } from 'vitest';
import type { Board, GraphNode, CustomEdge } from '../src/types/graph';

// Helper function logic mirroring DetailSidebar relationship extraction
function getDerivedRelations(board: Board, selectedNodeId: string) {
  const node = board.nodes.find((n) => n.id === selectedNodeId);
  if (!node) return null;

  interface RelationItem {
    id: string;
    tag?: string;
  }

  const prerequisites: RelationItem[] = [];
  const calls: RelationItem[] = [];
  const implementsRel: RelationItem[] = [];
  const applications: RelationItem[] = [];
  const related: RelationItem[] = [];

  const addUniqueItem = (list: RelationItem[], id: string, tag?: string) => {
    if (!id || id === node.id) return;
    if (!list.some((item) => item.id === id)) {
      list.push({ id, tag });
    }
  };

  if (node.parentId) {
    addUniqueItem(prerequisites, node.parentId, '父级概念');
  }

  (board.nodes || []).forEach((n) => {
    if (n.parentId === node.id) {
      addUniqueItem(applications, n.id, '子级概念');
    }
  });

  const legacyNode = node as any;
  if (Array.isArray(legacyNode.prerequisite)) {
    legacyNode.prerequisite.forEach((id: string) => addUniqueItem(prerequisites, id, '依赖项'));
  }
  if (Array.isArray(legacyNode.related)) {
    legacyNode.related.forEach((id: string) => addUniqueItem(related, id, '相关项'));
  }
  if (Array.isArray(legacyNode.application)) {
    legacyNode.application.forEach((id: string) => addUniqueItem(applications, id, '应用项'));
  }

  (board.edges || []).forEach((edge) => {
    if (edge.toNodeId === node.id) {
      if (edge.relationType === 'prerequisite' || edge.relationType === 'depends_on') {
        addUniqueItem(prerequisites, edge.fromNodeId, '前置依赖');
      } else if (edge.relationType === 'calls') {
        addUniqueItem(calls, edge.fromNodeId, '上游调用');
      } else if (edge.relationType === 'implements') {
        addUniqueItem(implementsRel, edge.fromNodeId, '被实现项');
      } else if (edge.relationType === 'application') {
        addUniqueItem(applications, edge.fromNodeId, '基础来源');
      } else if (edge.relationType === 'related') {
        addUniqueItem(related, edge.fromNodeId, '相关');
      }
    }

    if (edge.fromNodeId === node.id) {
      if (edge.relationType === 'depends_on' || edge.relationType === 'prerequisite') {
        if (edge.relationType === 'depends_on') {
          addUniqueItem(prerequisites, edge.toNodeId, '依赖目标');
        } else {
          addUniqueItem(applications, edge.toNodeId, '下游依赖');
        }
      } else if (edge.relationType === 'calls') {
        addUniqueItem(calls, edge.toNodeId, '下游调用');
      } else if (edge.relationType === 'implements') {
        addUniqueItem(implementsRel, edge.toNodeId, '实现接口');
      } else if (edge.relationType === 'application') {
        addUniqueItem(applications, edge.toNodeId, '应用落地');
      } else if (edge.relationType === 'related') {
        addUniqueItem(related, edge.toNodeId, '相关');
      }
    }
  });

  return {
    prerequisites,
    calls,
    implementsRel,
    applications,
    related
  };
}

describe('Sidebar Relationship Derivation', () => {
  const TEST_NODES: GraphNode[] = [
    { id: 'node-lcel', title: 'LCEL', domain: '编排', one_liner: 'LCEL', stage: 'stage-1' },
    { id: 'node-prompt', title: 'Prompt', domain: '编排', one_liner: 'Prompt', stage: 'stage-1' },
    { id: 'node-chat', title: 'ChatModel', domain: '模型', one_liner: 'ChatModel', stage: 'stage-1' },
    { id: 'node-agent', title: 'Agent', domain: 'Agent', one_liner: 'Agent', stage: 'stage-1' },
    { id: 'node-langgraph', title: 'LangGraph', domain: 'Agent', one_liner: 'LangGraph', stage: 'stage-1', parentId: 'node-agent' }
  ];

  const TEST_EDGES: CustomEdge[] = [
    { id: 'e1', fromNodeId: 'node-lcel', toNodeId: 'node-prompt', relationType: 'depends_on' },
    { id: 'e2', fromNodeId: 'node-agent', toNodeId: 'node-lcel', relationType: 'calls' },
    { id: 'e3', fromNodeId: 'node-langgraph', toNodeId: 'node-agent', relationType: 'implements' }
  ];

  const TEST_BOARD: Board = {
    id: 'b1',
    name: 'Board',
    topic: 'Topic',
    subtitle: 'sub',
    domains: ['编排', '模型', 'Agent'],
    expandedDomains: ['编排', '模型', 'Agent'],
    nodes: TEST_NODES,
    edges: TEST_EDGES
  };

  it('derives depends_on relationship for node-lcel correctly', () => {
    const res = getDerivedRelations(TEST_BOARD, 'node-lcel');
    expect(res).not.toBeNull();
    expect(res?.prerequisites).toEqual([{ id: 'node-prompt', tag: '依赖目标' }]);
    expect(res?.calls).toEqual([{ id: 'node-agent', tag: '上游调用' }]);
  });

  it('derives calls relationship for node-agent correctly', () => {
    const res = getDerivedRelations(TEST_BOARD, 'node-agent');
    expect(res).not.toBeNull();
    expect(res?.calls).toEqual([{ id: 'node-lcel', tag: '下游调用' }]);
    expect(res?.implementsRel).toEqual([{ id: 'node-langgraph', tag: '被实现项' }]);
    expect(res?.applications).toEqual([{ id: 'node-langgraph', tag: '子级概念' }]);
  });

  it('derives parentId for node-langgraph correctly', () => {
    const res = getDerivedRelations(TEST_BOARD, 'node-langgraph');
    expect(res).not.toBeNull();
    expect(res?.prerequisites).toEqual([{ id: 'node-agent', tag: '父级概念' }]);
    expect(res?.implementsRel).toEqual([{ id: 'node-agent', tag: '实现接口' }]);
  });
});
