import React from 'react';
import { Icon } from './Icons';

interface ZoomControlsProps {
  pct: number;
  onZoom: (factor: number) => void;
  onFit: () => void;
}

export const ZoomControls: React.FC<ZoomControlsProps> = ({
  pct,
  onZoom,
  onFit
}) => {
  const btnStyle: React.CSSProperties = {
    width: 30,
    height: 30,
    border: 'none',
    background: 'none',
    color: 'inherit',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  };

  const handleAction = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div
      className="absolute flex items-center gap-1 z-10"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        right: 24,
        bottom: 16,
        padding: 4,
        borderRadius: 8,
        background: 'var(--card-bg)',
        border: '1px solid var(--line)',
        color: 'var(--ink-soft)'
      }}
    >
      <button style={btnStyle} onClick={handleAction(() => onZoom(1 / 1.15))}>
        <Icon name="minus" size={16} />
      </button>

      <span style={{ fontSize: 13, padding: '0 6px' }}>{pct}%</span>

      <button style={btnStyle} onClick={handleAction(() => onZoom(1.15))}>
        <Icon name="plus" size={16} />
      </button>

      <span style={{ width: 1, height: 18, background: 'var(--line)' }} />

      <button style={btnStyle} onClick={handleAction(onFit)} title="适配视图">
        <Icon name="maximize" size={15} />
      </button>
    </div>
  );
};
