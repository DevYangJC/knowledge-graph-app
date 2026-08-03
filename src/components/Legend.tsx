import React from 'react';

export const Legend: React.FC = () => {
  const items = [
    { label: '前置依赖', dash: null, arrow: true, col: 'var(--accent)' },
    { label: '数据调用', dash: '4 3', arrow: true, col: 'var(--dom-sky)' },
    { label: '架构实现', dash: '4 3', arrow: true, col: 'var(--dom-violet)' },
    { label: '应用落地', dash: null, arrow: true, col: 'var(--dom-emerald)' },
    { label: '扩展关联', dash: '3 3', arrow: false, col: 'var(--edge-strong)' }
  ];

  return (
    <div
      className="absolute flex items-center gap-7 z-10 pointer-events-none"
      style={{
        left: 24,
        bottom: 20,
        fontSize: 12.5,
        color: 'var(--muted)'
      }}
    >
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <svg width="32" height="10">
            <line
              x1="0"
              y1="5"
              x2={item.arrow ? 24 : 32}
              y2="5"
              stroke={item.col}
              strokeWidth="1.6"
              strokeDasharray={item.dash || undefined}
            />
            {item.arrow && <path d="M24 1l6 4-6 4z" fill={item.col} />}
          </svg>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
};
