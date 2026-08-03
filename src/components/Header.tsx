import React, { useEffect, useState } from 'react';
import { useGraphStore } from '../store/useGraphStore';
import type { Theme } from '../types/graph';
import { BrainLogoIcon, Icon } from './Icons';
import { CreateBoardModal } from './Modals/CreateBoardModal';

export const Header: React.FC = () => {
  const {
    theme,
    setTheme,
    boardList,
    activeBoardId,
    loadBoard,
    saveCurrentBoard,
    deleteBoard,
    isSaving,
    saveStatusText,
    currentBoard,
    showConfirm
  } = useGraphStore();

  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    // 仅在应用初始化时执行一次。
    // 不能将 activeBoardId / fetchBoardList / loadBoard 放入依赖数组：
    //   - loadBoard 执行后会 set({ activeBoardId }), 导致 activeBoardId 变化
    //   - activeBoardId 变化会触发此 effect 重跑，造成画板循环重载和跳转到第一个画板
    // 通过 getState() 直接访问 store，彻底规避闭包捕获与依赖追踪问题。
    const { fetchBoardList, loadBoard, activeBoardId } = useGraphStore.getState();
    fetchBoardList().then(() => {
      loadBoard(activeBoardId);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const themes: { key: Theme; label: string }[] = [
    { key: 'claude', label: 'Claude' },
    { key: 'jetbrains', label: 'JetBrains' },
    { key: 'panda', label: 'Panda' }
  ];

  const handleSelectBoard = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === '__new__') {
      setIsModalOpen(true);
    } else {
      loadBoard(val);
    }
  };

  const handleDeleteCurrent = () => {
    if (activeBoardId === 'default-gbrain') {
      showConfirm({
        title: '提示',
        message: '【LangChain 核心知识图谱】为系统默认演示画板，无法删除。',
        type: 'alert',
        confirmText: '我知道了'
      });
      return;
    }
    showConfirm({
      title: '确认删除画板',
      message: `确定要删除画板【${currentBoard?.name || activeBoardId}】吗？删除后数据不可恢复。`,
      confirmText: '确认删除',
      danger: true,
      onConfirm: async () => {
        await deleteBoard(activeBoardId);
      }
    });
  };

  return (
    <>
      <header
        className="flex items-center justify-between px-6 shrink-0 z-10"
        style={{
          height: 64,
          background: 'var(--bar-bg)',
          borderBottom: '1px solid var(--line)'
        }}
      >
        {/* 左侧 Logo 与 画板选择 */}
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center rounded-full"
            style={{
              width: 34,
              height: 34,
              background: 'var(--card-bg)',
              border: '1px solid var(--line)',
              color: 'var(--accent)'
            }}
          >
            <BrainLogoIcon size={20} />
          </div>

          <span style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
            Agent Kit
          </span>

          <span
            style={{
              width: 1,
              height: 22,
              background: 'var(--line)',
              margin: '0 4px'
            }}
          />

          {/* 画板 Selector */}
          <div className="flex items-center gap-2">
            <select
              value={activeBoardId}
              onChange={handleSelectBoard}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                background: 'var(--card-bg)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontSize: 14,
                fontWeight: 500,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {boardList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.nodeCount} 概念)
                </option>
              ))}
              <option value="__new__">+ 新建画板...</option>
            </select>

            <button
              onClick={() => setIsModalOpen(true)}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                color: 'var(--accent)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              + 新建画板
            </button>

            {/* 自动保存状态指示 */}
            <span
              style={{
                fontSize: 12,
                padding: '4px 8px',
                borderRadius: 4,
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                color: saveStatusText === '保存中...' ? 'var(--dom-amber)' : saveStatusText === '有未保存更改' ? 'var(--dom-coral)' : 'var(--muted)'
              }}
            >
              {saveStatusText || '已保存'}
            </span>

            {/* 手动保存按钮 */}
            <button
              onClick={saveCurrentBoard}
              disabled={isSaving}
              className="flex items-center gap-1.5 hover-lift"
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                background: 'var(--accent)',
                border: 'none',
                color: 'var(--seg-ink)',
                fontSize: 13,
                fontWeight: 600,
                cursor: isSaving ? 'wait' : 'pointer'
              }}
            >
              <Icon name="copy" size={14} />
              {isSaving ? '保存中...' : '保存画板'}
            </button>

            {activeBoardId !== 'default-gbrain' && (
              <button
                onClick={handleDeleteCurrent}
                title="删除画板"
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  background: 'transparent',
                  border: '1px solid var(--line)',
                  color: 'var(--muted)',
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                删除
              </button>
            )}
          </div>
        </div>

        {/* 右侧 三套主题切换按钮 */}
        <div
          className="flex rounded-lg overflow-hidden"
          style={{ border: '1px solid var(--line)' }}
        >
          {themes.map((t) => {
            const isActive = t.key === theme;
            return (
              <button
                key={t.key}
                onClick={() => setTheme(t.key)}
                style={{
                  padding: '8px 20px',
                  fontSize: 14,
                  border: 'none',
                  cursor: 'pointer',
                  background: isActive ? 'var(--accent)' : 'transparent',
                  color: isActive ? 'var(--seg-ink)' : 'var(--ink-soft)',
                  fontWeight: isActive ? 600 : 400,
                  transition: 'all 0.15s ease'
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 新建画板 Modal */}
      <CreateBoardModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};
