import { create } from 'zustand';
import type { Theme } from '../types/graph.js';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  type?: 'confirm' | 'prompt' | 'alert';
  inputPlaceholder?: string;
  defaultValue?: string;
  onConfirm?: (inputValue?: string) => void;
}

export interface UIState {
  theme: Theme;
  setTheme: (theme: Theme) => void;

  selectedConceptId: string | null;
  setSelectedConceptId: (id: string | null) => void;

  isEditingNode: boolean;
  setIsEditingNode: (isEditing: boolean) => void;

  isConnectMode: boolean;
  setIsConnectMode: (enabled: boolean) => void;
  connectStartNodeId: string | null;
  setConnectStartNodeId: (id: string | null) => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;

  confirmModal: ConfirmOptions | null;
  showConfirm: (options: ConfirmOptions) => void;
  closeConfirm: () => void;

  isSaving: boolean;
  setIsSaving: (isSaving: boolean) => void;
  saveStatusText: string;
  setSaveStatusText: (text: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: 'panda',
  setTheme: (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    set({ theme });
  },

  selectedConceptId: null,
  setSelectedConceptId: (id) => set({ selectedConceptId: id }),

  isEditingNode: false,
  setIsEditingNode: (isEditing) => set({ isEditingNode: isEditing }),

  isConnectMode: false,
  setIsConnectMode: (enabled) => set({ isConnectMode: enabled, connectStartNodeId: null }),
  connectStartNodeId: null,
  setConnectStartNodeId: (id) => set({ connectStartNodeId: id }),

  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),

  confirmModal: null,
  showConfirm: (options) => set({ confirmModal: options }),
  closeConfirm: () => set({ confirmModal: null }),

  isSaving: false,
  setIsSaving: (isSaving) => set({ isSaving }),
  saveStatusText: '已保存',
  setSaveStatusText: (text) => set({ saveStatusText: text })
}));
