import React from 'react';
import type { GraphNode, Position } from '../../types/graph';
import { getDomainColor } from '../../hooks/useGraphLayout';
import { useGraphDataStore } from '../../store/useGraphDataStore';
import { useUIStore } from '../../store/useUIStore';
import { Icon } from '../Icons';

interface ConceptNodeProps {
  concept: GraphNode;
  pos: Position;
  isSelected: boolean;
}

export const ConceptNode: React.FC<ConceptNodeProps> = React.memo(({
  concept,
  pos,
  isSelected
}) => {
  const domainColor = getDomainColor(concept.domain);
  const quickAddChildNode = useGraphDataStore((s) => s.quickAddChildNode);
  const updateNode = useGraphDataStore((s) => s.updateNode);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setSelectedConceptId = useUIStore((s) => s.setSelectedConceptId);
  const setIsEditingNode = useUIStore((s) => s.setIsEditingNode);
  const isLeft = pos.x < 1400;

  const [isInlineEditing, setIsInlineEditing] = React.useState(false);
  const [tempTitle, setTempTitle] = React.useState(concept.title || concept.id);

  React.useEffect(() => {
    setTempTitle(concept.title || concept.id);
  }, [concept.title, concept.id]);

  const isSearching = !!searchQuery.trim();
  const matchesSearch = isSearching && (
    (concept.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    concept.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    concept.one_liner.toLowerCase().includes(searchQuery.toLowerCase()) ||
    concept.domain.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const opacity = isSearching ? (matchesSearch ? 1 : 0.25) : 1;

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedConceptId(concept.id);
    setIsEditingNode(true);
    setIsInlineEditing(true);
  };

  const handleTitleSubmit = () => {
    setIsInlineEditing(false);
    if (tempTitle.trim() && tempTitle.trim() !== (concept.title || concept.id)) {
      updateNode(concept.id, { title: tempTitle.trim() });
    }
  };

  const handleQuickAdd = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    quickAddChildNode(concept.id, pos);
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        transform: 'translate(-50%, -50%)',
        width: 190,
        opacity,
        transition: 'opacity 0.2s ease'
      }}
      data-node-id={concept.id}
      data-node-type="concept"
      onDoubleClick={handleDoubleClick}
      className="group relative flex items-center gap-3 hover-lift"
    >
      <div
        className="flex items-center gap-3"
        style={{
          width: '100%',
          padding: '9px 13px',
          borderRadius: 8,
          cursor: 'pointer',
          background: isSelected ? 'var(--card-bg)' : 'var(--node-dim-bg)',
          border: matchesSearch
            ? '2px solid var(--accent)'
            : isSelected
            ? '1.5px solid var(--accent)'
            : '1px solid var(--line)',
          boxShadow: matchesSearch
            ? '0 0 20px color-mix(in srgb, var(--accent) 50%, transparent)'
            : isSelected
            ? '0 0 18px color-mix(in srgb, var(--accent) 35%, transparent)'
            : 'none',
          transition: 'all 0.15s ease'
        }}
      >
        <span
          className={isSelected ? 'anim-pulse-glow' : undefined}
          style={{
            flexShrink: 0,
            width: 20,
            height: 20,
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: isSelected
              ? 'var(--accent)'
              : `color-mix(in srgb, ${domainColor} 18%, transparent)`,
            color: isSelected ? 'var(--seg-ink)' : domainColor,
            border: isSelected
              ? 'none'
              : `1px solid color-mix(in srgb, ${domainColor} 40%, transparent)`
          }}
        >
          {concept.iconName ? (
            <Icon name={concept.iconName} size={12} />
          ) : (
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 99,
                background: isSelected ? 'var(--seg-ink)' : domainColor
              }}
            />
          )}
        </span>

        <div style={{ overflow: 'hidden', flex: 1 }}>
          {isInlineEditing ? (
            <input
              type="text"
              autoFocus
              value={tempTitle}
              onChange={(e) => setTempTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleTitleSubmit();
                if (e.key === 'Escape') {
                  setTempTitle(concept.title || concept.id);
                  setIsInlineEditing(false);
                }
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
                color: 'var(--ink)',
                background: 'var(--bg)',
                border: '1px solid var(--accent)',
                borderRadius: 4,
                padding: '1px 4px',
                outline: 'none'
              }}
            />
          ) : (
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                color: 'var(--ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
              title="双击可直接修改节点名称"
            >
              {concept.title || concept.id}
            </div>
          )}
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--muted)',
              marginTop: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {concept.one_liner}
          </div>
        </div>
      </div>

      {/* 快捷加号 (+) 衍生节点按钮 (通过 onPointerDown 与 stopPropagation 阻止画布防捕获) */}
      <button
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
        }}
        onClick={handleQuickAdd}
        title="快捷添加关联节点"
        className={`opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all absolute ${isLeft ? '-left-3' : '-right-3'} top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full hover-lift z-30`}
        style={{
          width: 24,
          height: 24,
          background: 'var(--accent)',
          color: 'var(--seg-ink)',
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
