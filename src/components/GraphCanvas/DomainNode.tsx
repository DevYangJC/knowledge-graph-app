import React, { useState, useEffect } from 'react';
import type { Position } from '../../types/graph';
import { useGraphDataStore } from '../../store/useGraphDataStore';
import { useUIStore } from '../../store/useUIStore';
import { getDomainColor, getDomainIcon } from '../../hooks/useGraphLayout';
import { Icon } from '../Icons';

interface DomainNodeProps {
  domain: string;
  pos: Position;
  isOpen: boolean;
}

export const DomainNode: React.FC<DomainNodeProps> = React.memo(({
  domain,
  pos,
  isOpen
}) => {
  const currentBoard = useGraphDataStore((s) => s.currentBoard);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const renameDomain = useGraphDataStore((s) => s.renameDomain);
  const quickAddConceptToDomain = useGraphDataStore((s) => s.quickAddConceptToDomain);
  const color = getDomainColor(domain);
  const iconName = getDomainIcon(domain);
  const count = (currentBoard?.nodes || []).filter((n) => n.domain === domain).length;

  const [isEditing, setIsEditing] = useState(false);
  const [tempName, setTempName] = useState(domain);

  useEffect(() => {
    setTempName(domain);
  }, [domain]);

  const isSearching = !!searchQuery.trim();
  const matchesSearch = isSearching && (
    domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (currentBoard?.nodes || []).some(
      (n) => n.domain === domain && (
        n.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.one_liner.toLowerCase().includes(searchQuery.toLowerCase())
      )
    )
  );

  const opacity = isSearching ? (matchesSearch ? 1 : 0.3) : 1;

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleNameSubmit = () => {
    setIsEditing(false);
    if (tempName.trim() && tempName.trim() !== domain) {
      renameDomain(domain, tempName.trim());
    }
  };

  const handleQuickAddConcept = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    quickAddConceptToDomain(domain, pos);
  };

  const isLeft = pos.x < 1400;

  return (
    <div
      style={{
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        transform: 'translate(-50%, -50%)',
        opacity,
        transition: 'opacity 0.2s ease'
      }}
      data-node-id={'__dom__' + domain}
      data-node-type="hub"
      className="group relative"
      onDoubleClick={handleDoubleClick}
    >
      <div
        className="flex items-center gap-3.5 hover-lift lift-1"
        style={{
          padding: '14px 20px',
          borderRadius: 12,
          background: 'var(--card-bg)',
          whiteSpace: 'nowrap',
          cursor: 'grab',
          border: matchesSearch
            ? `2.5px solid var(--accent)`
            : `2px solid color-mix(in srgb, ${color} ${isOpen ? 90 : 60}%, transparent)`,
          boxShadow: matchesSearch
            ? `0 0 28px color-mix(in srgb, var(--accent) 60%, transparent)`
            : `0 0 26px color-mix(in srgb, ${color} ${isOpen ? 35 : 18}%, transparent), 0 4px 12px rgba(0,0,0,.35)`
        }}
      >
        <span
          className="flex items-center justify-center"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            color: color,
            background: `color-mix(in srgb, ${color} 20%, transparent)`,
            border: `1px solid color-mix(in srgb, ${color} 35%, transparent)`
          }}
        >
          <Icon name={iconName} size={20} strokeWidth={1.8} />
        </span>

        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: 0.5,
                color: color,
                textTransform: 'uppercase'
              }}
            >
              能力域 Hub
            </span>
          </div>

          {isEditing ? (
            <input
              type="text"
              autoFocus
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onBlur={handleNameSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNameSubmit();
                if (e.key === 'Escape') {
                  setTempName(domain);
                  setIsEditing(false);
                }
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: 'var(--ink)',
                background: 'var(--bg)',
                border: '1px solid var(--accent)',
                borderRadius: 4,
                padding: '1px 6px',
                outline: 'none',
                width: 120
              }}
            />
          ) : (
            <span
              style={{ fontSize: 16.5, fontWeight: 700, color: 'var(--ink)' }}
              title="双击修改能力域名称 (按住拖拽可带动整个组平移)"
            >
              {domain}
            </span>
          )}
        </div>

        <span
          className="flex items-center justify-center"
          style={{
            minWidth: 30,
            height: 26,
            padding: '0 9px',
            borderRadius: 99,
            fontSize: 13,
            background: `color-mix(in srgb, ${color} 22%, transparent)`,
            color: color,
            fontWeight: 700,
            border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`
          }}
        >
          {isOpen ? count : '+' + count}
        </span>
        <span
          style={{
            color: 'var(--muted)',
            transform: isOpen ? 'rotate(90deg)' : 'none',
            transition: 'transform .2s'
          }}
        >
          <Icon name="chev" size={15} />
        </span>
      </div>

      {/* 快捷 + 号：为二级能力域节点衍生增加三级概念节点 */}
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={handleQuickAddConcept}
        title={`在【${domain}】能力域下衍生新建概念节点`}
        className={`opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all absolute ${isLeft ? '-left-3' : '-right-3'} top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full hover-lift z-30`}
        style={{
          width: 24,
          height: 24,
          background: color,
          color: 'var(--card-bg)',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(0,0,0,0.35)'
        }}
      >
        <Icon name="plus" size={14} strokeWidth={2.6} />
      </button>
    </div>
  );
});
