import { create } from 'zustand';
import type {
  Board,
  GraphNode,
  CustomEdge,
  RelationType
} from '../types/graph.js';

export interface GraphDataState {
  currentBoard: Board | null;
  expandedDomains: Set<string>;
  pinnedPositions: Record<string, { x: number; y: number }>;

  // Pure data actions
  setBoardData: (board: Board | null) => void;
  addNode: (node: GraphNode) => void;
  quickAddChildNode: (parentNodeId: string, parentPos?: { x: number; y: number }) => void;
  quickAddConceptToDomain: (domain: string, hubPos?: { x: number; y: number }) => void;
  updateNode: (id: string, updates: Partial<GraphNode>) => void;
  deleteNode: (id: string) => void;
  addEdge: (fromNodeId: string, toNodeId: string, relationType: RelationType) => void;
  deleteEdge: (edgeId: string) => void;

  addDomain: (domainName: string) => void;
  renameDomain: (oldDomain: string, newDomain: string) => void;
  deleteDomain: (domainName: string) => void;
  updateBoardTopic: (newTopic: string) => void;
  moveDomainGroup: (domain: string, deltaX: number, deltaY: number) => void;

  setPinnedPosition: (id: string, x: number, y: number) => void;
  unpinNode: (id: string) => void;
  resetPinnedPositions: () => void;
  toggleDomain: (domain: string) => void;
}

export const useGraphDataStore = create<GraphDataState>((set) => ({
  currentBoard: null,
  expandedDomains: new Set(),
  pinnedPositions: {},

  setBoardData: (board) => {
    if (!board) {
      set({ currentBoard: null, expandedDomains: new Set(), pinnedPositions: {} });
      return;
    }
    const pinned: Record<string, { x: number; y: number }> = {
      ...(board.pinnedPositions || {})
    };
    (board.nodes || []).forEach((n) => {
      if (n.pinnedPos) pinned[n.id] = n.pinnedPos;
    });

    set({
      currentBoard: board,
      expandedDomains: new Set(board.expandedDomains || board.domains || []),
      pinnedPositions: pinned
    });
  },

  addNode: (node) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const updatedNodes = [...(state.currentBoard.nodes || []), node];
      return {
        currentBoard: {
          ...state.currentBoard,
          nodes: updatedNodes
        }
      };
    }),

  quickAddChildNode: (parentNodeId, _parentPos) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const parentNode = state.currentBoard.nodes.find((n) => n.id === parentNodeId);
      const domain = parentNode ? parentNode.domain : (state.currentBoard.domains[0] || '通用');
      const uniqueEntropy = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const newId = `${parentNodeId}-sub-${uniqueEntropy}`;

      const newNode: GraphNode = {
        id: newId,
        title: `${parentNode?.title || '概念'} 的子节点`,
        domain,
        parentId: parentNodeId,
        one_liner: '新衍生概念节点：点击右侧卡片可编辑具体描述与标题',
        stage: 'stage-1',
        iconName: 'star',
        links: []
      };

      return {
        currentBoard: {
          ...state.currentBoard,
          nodes: [...(state.currentBoard.nodes || []), newNode]
        }
      };
    }),

  quickAddConceptToDomain: (domain, _hubPos) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const uniqueEntropy = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const domainSlug = domain.toLowerCase().replace(/\s+/g, '-');
      const newId = `${domainSlug}-concept-${uniqueEntropy}`;

      const newNode: GraphNode = {
        id: newId,
        title: `${domain} 新概念`,
        domain,
        one_liner: '新衍生概念节点：双击节点或在右侧编辑卡片填写详细描述',
        stage: 'stage-1',
        iconName: 'star',
        links: []
      };

      const updatedExpanded = new Set(state.expandedDomains);
      updatedExpanded.add(domain);

      return {
        currentBoard: {
          ...state.currentBoard,
          nodes: [...(state.currentBoard.nodes || []), newNode]
        },
        expandedDomains: updatedExpanded
      };
    }),

  updateNode: (id, updates) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const updatedNodes = (state.currentBoard.nodes || []).map((n) =>
        n.id === id ? { ...n, ...updates } : n
      );
      return {
        currentBoard: {
          ...state.currentBoard,
          nodes: updatedNodes
        }
      };
    }),

  deleteNode: (id) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const updatedNodes = (state.currentBoard.nodes || []).filter((n) => n.id !== id);
      const updatedEdges = (state.currentBoard.edges || []).filter(
        (e) => e.fromNodeId !== id && e.toNodeId !== id
      );

      return {
        currentBoard: {
          ...state.currentBoard,
          nodes: updatedNodes,
          edges: updatedEdges
        }
      };
    }),

  addEdge: (fromNodeId, toNodeId, relationType) =>
    set((state) => {
      if (!state.currentBoard) return state;
      if (fromNodeId === toNodeId) return state;

      const exists = (state.currentBoard.edges || []).some(
        (e) =>
          e.fromNodeId === fromNodeId &&
          e.toNodeId === toNodeId &&
          e.relationType === relationType
      );
      if (exists) return state;

      const newEdge: CustomEdge = {
        id: `edge-${Date.now()}`,
        fromNodeId,
        toNodeId,
        relationType
      };

      return {
        currentBoard: {
          ...state.currentBoard,
          edges: [...(state.currentBoard.edges || []), newEdge]
        }
      };
    }),

  deleteEdge: (edgeId) =>
    set((state) => {
      if (!state.currentBoard) return state;
      return {
        currentBoard: {
          ...state.currentBoard,
          edges: (state.currentBoard.edges || []).filter((e) => e.id !== edgeId)
        }
      };
    }),

  addDomain: (domainName) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const name = domainName.trim();
      if (!name || (state.currentBoard.domains || []).includes(name)) return state;
      const updatedDomains = [...state.currentBoard.domains, name];
      const updatedExpanded = new Set(state.expandedDomains);
      updatedExpanded.add(name);
      return {
        currentBoard: {
          ...state.currentBoard,
          domains: updatedDomains,
          expandedDomains: Array.from(updatedExpanded)
        },
        expandedDomains: updatedExpanded
      };
    }),

  renameDomain: (oldDomain, newDomain) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const trimmed = newDomain.trim();
      if (!trimmed || trimmed === oldDomain) return state;
      const updatedDomains = (state.currentBoard.domains || []).map((d) =>
        d === oldDomain ? trimmed : d
      );
      const updatedExpanded = new Set<string>();
      state.expandedDomains.forEach((d) => {
        updatedExpanded.add(d === oldDomain ? trimmed : d);
      });
      const updatedNodes = (state.currentBoard.nodes || []).map((n) =>
        n.domain === oldDomain ? { ...n, domain: trimmed } : n
      );
      const nextPinned = { ...state.pinnedPositions };
      if (nextPinned['__dom__' + oldDomain]) {
        nextPinned['__dom__' + trimmed] = nextPinned['__dom__' + oldDomain];
        delete nextPinned['__dom__' + oldDomain];
      }
      return {
        currentBoard: {
          ...state.currentBoard,
          domains: updatedDomains,
          expandedDomains: Array.from(updatedExpanded),
          nodes: updatedNodes,
          pinnedPositions: nextPinned
        },
        expandedDomains: updatedExpanded,
        pinnedPositions: nextPinned
      };
    }),

  deleteDomain: (domainName) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const updatedDomains = (state.currentBoard.domains || []).filter((d) => d !== domainName);
      const updatedExpanded = new Set(state.expandedDomains);
      updatedExpanded.delete(domainName);
      const updatedNodes = (state.currentBoard.nodes || []).filter((n) => n.domain !== domainName);
      const deletedNodeIds = new Set(
        (state.currentBoard.nodes || []).filter((n) => n.domain === domainName).map((n) => n.id)
      );
      const updatedEdges = (state.currentBoard.edges || []).filter(
        (e) => !deletedNodeIds.has(e.fromNodeId) && !deletedNodeIds.has(e.toNodeId)
      );
      const nextPinned = { ...state.pinnedPositions };
      delete nextPinned['__dom__' + domainName];
      deletedNodeIds.forEach((id) => delete nextPinned[id]);

      return {
        currentBoard: {
          ...state.currentBoard,
          domains: updatedDomains,
          expandedDomains: Array.from(updatedExpanded),
          nodes: updatedNodes,
          edges: updatedEdges,
          pinnedPositions: nextPinned
        },
        expandedDomains: updatedExpanded,
        pinnedPositions: nextPinned
      };
    }),

  updateBoardTopic: (newTopic) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const trimmed = newTopic.trim();
      if (!trimmed) return state;
      return {
        currentBoard: {
          ...state.currentBoard,
          topic: trimmed,
          name: trimmed
        }
      };
    }),

  moveDomainGroup: (domain, deltaX, deltaY) =>
    set((state) => {
      if (!state.currentBoard) return state;
      const domKey = '__dom__' + domain;
      const currentDomPos = state.pinnedPositions[domKey];
      const newDomPos = currentDomPos
        ? { x: currentDomPos.x + deltaX, y: currentDomPos.y + deltaY }
        : undefined;

      const nextPinned = { ...state.pinnedPositions };
      if (newDomPos) {
        nextPinned[domKey] = newDomPos;
      }

      const updatedNodes = (state.currentBoard.nodes || []).map((n) => {
        if (n.domain === domain) {
          const curPos = nextPinned[n.id] || n.pinnedPos;
          if (curPos) {
            const updatedPos = { x: curPos.x + deltaX, y: curPos.y + deltaY };
            nextPinned[n.id] = updatedPos;
            return { ...n, pinnedPos: updatedPos };
          }
        }
        return n;
      });

      return {
        pinnedPositions: nextPinned,
        currentBoard: {
          ...state.currentBoard,
          nodes: updatedNodes
        }
      };
    }),

  setPinnedPosition: (id, x, y) =>
    set((state) => {
      const currentBoard = state.currentBoard;
      const updatedNodes = currentBoard
        ? (currentBoard.nodes || []).map((n) =>
            n.id === id ? { ...n, pinnedPos: { x, y } } : n
          )
        : [];

      return {
        pinnedPositions: {
          ...state.pinnedPositions,
          [id]: { x, y }
        },
        currentBoard: currentBoard
          ? {
              ...currentBoard,
              nodes: updatedNodes
            }
          : null
      };
    }),

  unpinNode: (id) =>
    set((state) => {
      const next = { ...state.pinnedPositions };
      delete next[id];
      return { pinnedPositions: next };
    }),

  resetPinnedPositions: () => set({ pinnedPositions: {} }),

  toggleDomain: (domain) =>
    set((state) => {
      const next = new Set(state.expandedDomains);
      if (next.has(domain)) {
        next.delete(domain);
      } else {
        next.add(domain);
      }
      return { expandedDomains: next };
    })
}));
