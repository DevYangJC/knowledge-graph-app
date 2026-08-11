import React from 'react';
import type { Edge } from '../../types/graph';

interface SvgEdgesProps {
  edges: Edge[];
}

export const SvgEdges: React.FC<SvgEdgesProps> = React.memo(({ edges }) => {
  return (
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible',
        pointerEvents: 'none'
      }}
    >
      <defs>
        {/* 箭头标记 */}
        <marker
          id="marker-accent"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
        </marker>
        <marker
          id="marker-grey"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge-strong)" />
        </marker>
      </defs>

      {edges.map((edge) => {
        const flowColor =
          edge.stroke === 'var(--edge-strong)'
            ? 'var(--edge-strong)'
            : 'var(--accent)';

        return (
          <g key={edge.key}>
            {/* 主连接底线 */}
            <path
              d={edge.d}
              fill="none"
              vectorEffect="non-scaling-stroke"
              stroke={edge.stroke}
              strokeWidth={edge.w}
              strokeOpacity={edge.op}
              strokeDasharray={edge.dash}
              markerEnd={
                edge.marker === 'a'
                  ? 'url(#marker-accent)'
                  : edge.marker === 'g'
                  ? 'url(#marker-grey)'
                  : undefined
              }
              strokeLinecap="round"
              style={{
                filter: edge.glow
                  ? `drop-shadow(0 0 ${edge.glow}px color-mix(in srgb, ${flowColor} 55%, transparent))`
                  : undefined
              }}
            />

            {/* 所有线段开启动态流动发光效果 (Line Flow Animation for ALL edges) */}
            <path
              className="anim-flow"
              d={edge.d}
              fill="none"
              vectorEffect="non-scaling-stroke"
              stroke={flowColor}
              strokeWidth={(edge.w || 1.2) + 0.6}
              strokeLinecap="round"
              strokeOpacity={0.95}
              strokeDasharray="6 15"
              style={
                {
                  '--flow-len': 21,
                  filter: `drop-shadow(0 0 4px color-mix(in srgb, ${flowColor} 85%, transparent))`
                } as React.CSSProperties
              }
            />

            {/* 连线中央弧线位置渲染语义 Label Pill 标签 */}
            {edge.label && edge.labelPos && (
              <g
                transform={`translate(${edge.labelPos.x}, ${edge.labelPos.y})`}
                style={{ pointerEvents: 'none' }}
              >
                <rect
                  x="-24"
                  y="-10"
                  width="48"
                  height="20"
                  rx="10"
                  ry="10"
                  fill="var(--card-bg)"
                  stroke={edge.stroke}
                  strokeWidth="1.4"
                  style={{
                    filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.38))'
                  }}
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {edge.label}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
});
