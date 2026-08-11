import React, { useState } from 'react';
import { useGraphStore } from '../store/useGraphStore';
import { Icon } from './Icons';
import { CreateNodeModal } from './Modals/CreateNodeModal';
import { toPng } from 'html-to-image';
import { exportBoardToHtml } from '../utils/exportHtml';

export const Toolbar: React.FC = () => {
  const {
    currentBoard,
    theme,
    searchQuery,
    setSearchQuery,
    isConnectMode,
    setIsConnectMode,
    addDomain,
    showConfirm
  } = useGraphStore();

  const [isNodeModalOpen, setIsNodeModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportHtml = () => {
    if (!currentBoard) return;
    exportBoardToHtml(currentBoard, theme);
  };

  const handleAddDomainPrompt = () => {
    showConfirm({
      title: '新增二级能力域节点',
      message: '请输入能力域节点的名称（例如：应用集成、计算引擎等）：',
      type: 'prompt',
      defaultValue: '核心模块',
      inputPlaceholder: '如：核心能力',
      confirmText: '确认新增',
      onConfirm: (name) => {
        if (name && name.trim()) {
          addDomain(name.trim());
        }
      }
    });
  };

  const handleExportPng = async () => {
    const canvasContainer = document.getElementById('graph-canvas-root');
    if (!canvasContainer) {
      showConfirm({
        title: '提示',
        message: '未查找到画布容器，请稍后再试',
        type: 'alert'
      });
      return;
    }

    setIsExporting(true);
    try {
      // pixelRatio: 2 强制 2 倍像素比输出，保证高清（不依赖显示器 devicePixelRatio）
      const dataUrl = await toPng(canvasContainer, {
        cacheBust: true,
        pixelRatio: 2
      });
      const link = document.createElement('a');
      link.download = `${currentBoard?.name || 'knowledge-graph'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export PNG failed:', err);
      showConfirm({
        title: '导出失败',
        message: '导出 PNG 高清图片时失败，请重试',
        type: 'alert'
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <div
        className="flex items-center justify-between px-6 shrink-0 z-10"
        style={{
          height: 58,
          background: 'var(--bar-bg)',
          borderBottom: '1px solid var(--line)'
        }}
      >
        {/* 左侧：搜索框与增改功能按钮 */}
        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-2 shrink-0"
            style={{
              width: 280,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'var(--bg)',
              border: '1px solid var(--line)',
              color: 'var(--muted)'
            }}
          >
            <Icon name="search" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索概念、ID 或能力域…"
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 14,
                color: 'var(--ink)',
                width: '100%'
              }}
            />
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>⌘K</span>
          </div>

          {/* 新增能力域 (二级节点) 按钮 */}
          <button
            onClick={handleAddDomainPrompt}
            className="flex items-center gap-1.5 hover-lift"
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              background: 'var(--bg)',
              border: '1px solid var(--dom-amber)',
              color: 'var(--dom-amber)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Icon name="folder" size={15} />
            + 新增能力域
          </button>

          {/* 添加概念节点 (三级节点) 按钮 */}
          <button
            onClick={() => setIsNodeModalOpen(true)}
            className="flex items-center gap-1.5 hover-lift"
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              background: 'var(--bg)',
              border: '1px solid var(--accent)',
              color: 'var(--accent)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Icon name="plus" size={15} />
            + 添加概念节点
          </button>

          {/* 连线模式 Toggle 按钮 */}
          <button
            onClick={() => setIsConnectMode(!isConnectMode)}
            className="flex items-center gap-1.5 hover-lift"
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              background: isConnectMode ? 'var(--accent)' : 'var(--bg)',
              border: `1px solid ${isConnectMode ? 'var(--accent)' : 'var(--line)'}`,
              color: isConnectMode ? 'var(--seg-ink)' : 'var(--ink-soft)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Icon name="tree" size={15} />
            {isConnectMode ? '退出连线' : '连线模式'}
          </button>
        </div>

        {/* 中间操作提示 */}
        <span
          className="flex-1 text-center"
          style={{ fontSize: 13, color: 'var(--muted)', whiteSpace: 'nowrap' }}
        >
          {isConnectMode
            ? '⚡ 连线模式开启：请依次点击 [起始节点] 与 [目标节点] 建立关系'
            : '点击能力域展开/收起 · 拖拽节点自由定位 · 拖拽空白平移、滚轮缩放'}
        </span>

        {/* 右侧：导出 HTML & PNG 按钮 */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportHtml}
            className="flex items-center gap-1.5 hover-lift"
            title="导出为包含主题、手级动效、视口缩放与详情侧边栏的独立 HTML 静态网页"
            style={{
              padding: '7px 15px',
              borderRadius: 8,
              background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
              color: 'var(--accent)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Icon name="layers" size={15} />
            导出 HTML
          </button>

          <button
            onClick={handleExportPng}
            disabled={isExporting}
            className="flex items-center gap-1.5 hover-lift"
            style={{
              padding: '7px 15px',
              borderRadius: 8,
              background: 'var(--card-bg)',
              border: '1px solid var(--line)',
              color: 'var(--ink)',
              fontSize: 13,
              fontWeight: 500,
              cursor: isExporting ? 'wait' : 'pointer'
            }}
          >
            <Icon name="maximize" size={15} />
            {isExporting ? '导出中...' : '导出 PNG'}
          </button>
        </div>
      </div>

      {/* 创建节点 Modal */}
      <CreateNodeModal
        isOpen={isNodeModalOpen}
        onClose={() => setIsNodeModalOpen(false)}
      />
    </>
  );
};
