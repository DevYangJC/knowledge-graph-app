import React, { useState, useEffect } from 'react';
import type { Position } from '../../types/graph';
import { useGraphDataStore } from '../../store/useGraphDataStore';
import { useUIStore } from '../../store/useUIStore';
import { Icon } from '../Icons';

interface TopicNodeProps {
  pos: Position;
}

export const TopicNode: React.FC<TopicNodeProps> = React.memo(({ pos }) => {
  const currentBoard = useGraphDataStore((s) => s.currentBoard);
  const updateBoardTopic = useGraphDataStore((s) => s.updateBoardTopic);
  const addDomain = useGraphDataStore((s) => s.addDomain);
  const showConfirm = useUIStore((s) => s.showConfirm);

  const topic = currentBoard?.topic || '知识图谱';
  const subtitle = `${currentBoard?.nodes?.length || 0} 概念 · ${currentBoard?.domains?.length || 0} 能力域`;

  const [isEditing, setIsEditing] = useState(false);
  const [tempTopic, setTempTopic] = useState(topic);

  useEffect(() => {
    setTempTopic(topic);
  }, [topic]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleSubmit = () => {
    setIsEditing(false);
    if (tempTopic.trim() && tempTopic.trim() !== topic) {
      updateBoardTopic(tempTopic.trim());
    }
  };

  const handleAddDomain = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    showConfirm({
      title: '衍生新能力域节点',
      message: '请输入能力域节点的名称：',
      type: 'prompt',
      defaultValue: '新能力域',
      inputPlaceholder: '能力域名称',
      confirmText: '确认添加',
      onConfirm: (domainName) => {
        if (domainName && domainName.trim()) {
          addDomain(domainName.trim());
        }
      }
    });
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        transform: 'translate(-50%, -50%)',
        userSelect: 'none'
      }}
      data-node-id="__topic__"
      data-node-type="topic"
      className="group relative"
      onDoubleClick={handleDoubleClick}
    >
      <div
        className="radial-light hover-lift"
        style={{
          width: 300,
          padding: '22px 26px',
          borderRadius: 10,
          background: 'var(--card-bg)',
          border: '1.5px solid var(--accent)',
          boxShadow: '0 0 40px color-mix(in srgb, var(--accent) 22%, transparent)',
          cursor: 'pointer'
        }}
      >
        <div className="flex items-center justify-between">
          <div style={{ fontSize: 13, letterSpacing: 1, color: 'var(--muted)' }}>
            核心主题 (一级节点)
          </div>
          <span style={{ fontSize: 11, color: 'var(--muted)', opacity: 0.8 }}>双击修改名称</span>
        </div>

        {isEditing ? (
          <input
            type="text"
            autoFocus
            value={tempTopic}
            onChange={(e) => setTempTopic(e.target.value)}
            onBlur={handleSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
              if (e.key === 'Escape') {
                setTempTopic(topic);
                setIsEditing(false);
              }
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              fontSize: 22,
              fontWeight: 600,
              color: 'var(--ink)',
              marginTop: 6,
              background: 'var(--bg)',
              border: '1px solid var(--accent)',
              borderRadius: 6,
              padding: '2px 8px',
              outline: 'none'
            }}
          />
        ) : (
          <div
            style={{
              fontSize: 26,
              fontWeight: 600,
              color: 'var(--ink)',
              marginTop: 6,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
            title="双击修改主题名称"
          >
            {topic}
          </div>
        )}

        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
            color: 'var(--muted)',
            marginTop: 8
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* 快捷 + 号：为一级节点新增二级能力域节点 */}
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={handleAddDomain}
        title="快捷新增二级能力域节点"
        className="opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all absolute -right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full hover-lift z-30"
        style={{
          width: 26,
          height: 26,
          background: 'var(--accent)',
          color: 'var(--seg-ink)',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(0,0,0,0.35)'
        }}
      >
        <Icon name="plus" size={15} strokeWidth={2.8} />
      </button>
    </div>
  );
});
