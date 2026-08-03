import { useGraphDataStore, type GraphDataState } from './useGraphDataStore.js';
import { useBoardStore, type BoardState } from './useBoardStore.js';
import { useUIStore, type UIState, type ConfirmOptions } from './useUIStore.js';

export type { ConfirmOptions };

export interface CombinedGraphStore extends GraphDataState, BoardState, UIState {}

// Unified facade hook to maintain 100% backwards compatibility across existing components
export function useGraphStore(): CombinedGraphStore;
export function useGraphStore<T>(selector: (state: CombinedGraphStore) => T): T;
export function useGraphStore<T>(selector?: (state: CombinedGraphStore) => T): any {
  const dataState = useGraphDataStore();
  const boardState = useBoardStore();
  const uiState = useUIStore();

  const combined: CombinedGraphStore = {
    ...dataState,
    ...boardState,
    ...uiState
  };

  if (selector) {
    return selector(combined);
  }
  return combined;
}

useGraphStore.getState = (): CombinedGraphStore => {
  const dataState = useGraphDataStore.getState();
  const boardState = useBoardStore.getState();
  const uiState = useUIStore.getState();

  return {
    ...dataState,
    ...boardState,
    ...uiState
  };
};

useGraphStore.setState = (partial: Partial<CombinedGraphStore>) => {
  if (partial.currentBoard !== undefined || partial.expandedDomains !== undefined || partial.pinnedPositions !== undefined) {
    useGraphDataStore.setState(partial as any);
  }
  if (partial.boardList !== undefined || partial.activeBoardId !== undefined || partial.isSaving !== undefined) {
    useBoardStore.setState(partial as any);
  }
  if (partial.theme !== undefined || partial.selectedConceptId !== undefined || partial.searchQuery !== undefined || partial.confirmModal !== undefined) {
    useUIStore.setState(partial as any);
  }
};

useGraphStore.subscribe = (listener: (state: CombinedGraphStore, prevState: CombinedGraphStore | null) => void) => {
  const unsubData = useGraphDataStore.subscribe(() => listener(useGraphStore.getState(), null));
  const unsubBoard = useBoardStore.subscribe(() => listener(useGraphStore.getState(), null));
  const unsubUI = useUIStore.subscribe(() => listener(useGraphStore.getState(), null));

  return () => {
    unsubData();
    unsubBoard();
    unsubUI();
  };
};
