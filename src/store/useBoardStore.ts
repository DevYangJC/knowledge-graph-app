import { create } from 'zustand';
import type { Board, BoardSummary } from '../types/graph.js';
import { useGraphDataStore } from './useGraphDataStore.js';
import { useUIStore } from './useUIStore.js';

declare global {
  interface Window {
    __INITIAL_BOARD_DATA__?: Board;
  }
}

const API_BASE = '/api';

export interface BoardState {
  boardList: BoardSummary[];
  activeBoardId: string;
  isSaving: boolean;

  fetchBoardList: () => Promise<void>;
  loadBoard: (id: string) => Promise<void>;
  createBoard: (name: string, topic: string, domains: string[]) => Promise<void>;
  saveCurrentBoard: () => Promise<void>;
  deleteBoard: (id: string) => Promise<void>;
}

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let isSubscribedToAutoSave = false;

export const useBoardStore = create<BoardState>((set, get) => ({
  boardList: [],
  activeBoardId: typeof localStorage !== 'undefined' ? localStorage.getItem('activeBoardId') || 'default-gbrain' : 'default-gbrain',
  isSaving: false,

  fetchBoardList: async () => {
    if (typeof window !== 'undefined' && window.__INITIAL_BOARD_DATA__) {
      const b = window.__INITIAL_BOARD_DATA__;
      set({
        boardList: [
          {
            id: b.id,
            name: b.name,
            topic: b.topic,
            subtitle: b.subtitle || '',
            nodeCount: (b.nodes || []).length
          }
        ]
      });
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/boards`);
      if (res.ok) {
        const list = await res.json();
        set({ boardList: list });
      }
    } catch (err) {
      console.error('Failed to fetch board list:', err);
    }
  },

  loadBoard: async (id: string) => {
    if (typeof window !== 'undefined' && window.__INITIAL_BOARD_DATA__) {
      const board = window.__INITIAL_BOARD_DATA__;
      useGraphDataStore.getState().setBoardData(board);
      set({ activeBoardId: board.id });
      useUIStore.getState().setSaveStatusText('已保存');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/boards/${id}`);
      if (!res.ok) {
        if (id !== 'default-gbrain') {
          get().loadBoard('default-gbrain');
        }
        return;
      }
      const board: Board = await res.json();

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('activeBoardId', id);
        }
      } catch {
        // ignore localStorage errors
      }

      useGraphDataStore.getState().setBoardData(board);
      set({ activeBoardId: id });

      const firstNodeId = board.nodes && board.nodes.length > 0 ? board.nodes[0].id : null;
      const ui = useUIStore.getState();
      ui.setSelectedConceptId(firstNodeId);
      ui.setIsEditingNode(false);
      ui.setIsConnectMode(false);
      ui.setConnectStartNodeId(null);
      ui.setSaveStatusText('已保存');

      // Clear any pending auto-save timer when loading a new board
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = null;
      }
    } catch (err) {
      console.error('Failed to load board:', err);
    }
  },

  createBoard: async (name: string, topic: string, domains: string[]) => {
    try {
      const res = await fetch(`${API_BASE}/boards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          topic,
          subtitle: `0 概念 · ${domains.length} 能力域`,
          domains
        })
      });
      const newBoard: Board = await res.json();
      await get().fetchBoardList();
      await get().loadBoard(newBoard.id);
    } catch (err) {
      console.error('Failed to create board:', err);
    }
  },

  saveCurrentBoard: async () => {
    // Clear pending auto save timer if manual save was called
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }

    const { activeBoardId } = get();
    const { currentBoard, expandedDomains, pinnedPositions } = useGraphDataStore.getState();
    if (!currentBoard) return;

    set({ isSaving: true });
    const ui = useUIStore.getState();
    ui.setIsSaving(true);
    ui.setSaveStatusText('保存中...');

    try {
      const updatedNodes = (currentBoard.nodes || []).map((node) => ({
        ...node,
        pinnedPos: pinnedPositions[node.id] || node.pinnedPos
      }));

      const dynamicSubtitle = `${updatedNodes.length} 概念 · ${(currentBoard.domains || []).length} 能力域`;

      const payload: Board = {
        ...currentBoard,
        subtitle: dynamicSubtitle,
        expandedDomains: Array.from(expandedDomains),
        nodes: updatedNodes,
        pinnedPositions: pinnedPositions,
        updatedAt: new Date().toISOString()
      };

      const res = await fetch(`${API_BASE}/boards/${activeBoardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const savedBoard: Board = await res.json();
        useGraphDataStore.getState().setBoardData(savedBoard);
        ui.setSaveStatusText('已保存');
      } else {
        ui.setSaveStatusText('保存失败');
      }

      await get().fetchBoardList();
    } catch (err) {
      console.error('Failed to save board:', err);
      ui.setSaveStatusText('保存失败');
    } finally {
      set({ isSaving: false });
      ui.setIsSaving(false);
    }
  },

  deleteBoard: async (id: string) => {
    try {
      await fetch(`${API_BASE}/boards/${id}`, { method: 'DELETE' });
      await get().fetchBoardList();
      const list = get().boardList;
      if (list.length > 0) {
        await get().loadBoard(list[0].id);
      }
    } catch (err) {
      console.error('Failed to delete board:', err);
    }
  }
}));

// Setup 2-second debounced auto-save listener on useGraphDataStore
if (!isSubscribedToAutoSave) {
  isSubscribedToAutoSave = true;
  useGraphDataStore.subscribe((state, prevState) => {
    if (state.currentBoard && state.currentBoard !== prevState.currentBoard) {
      useUIStore.getState().setSaveStatusText('有未保存更改');
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
      }
      autoSaveTimer = setTimeout(() => {
        useBoardStore.getState().saveCurrentBoard();
      }, 2000);
    }
  });
}
