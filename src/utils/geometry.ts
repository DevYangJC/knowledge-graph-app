import type { Position, NodeSize } from '../types/graph';

const NODE_SIZES: Record<string, NodeSize> = {
  topic: { hw: 156, hh: 82, gap: 16 },
  hub: { hw: 130, hh: 32, gap: 14 },
  concept: { hw: 98, hh: 27, gap: 14 }
};

/**
 * 自适应曲率：根据两点距离计算合适的 curveOffset。
 * 近距离弯小（不突兀），远距离弯大（有弧度感）。
 */
export function adaptiveCurveOffset(p1: Position, p2: Position): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy);
  return Math.max(8, Math.min(48, dist * 0.14));
}

export function calcBezierCurve(
  p1: Position,
  p2: Position,
  curveOffset: number = 0
): string {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / dist) * curveOffset;
  const cy = my + (dx / dist) * curveOffset;
  return `M${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;
}

export function calcQuadraticBezierMidpoint(
  p1: Position,
  p2: Position,
  curveOffset: number = 0
): Position {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / dist) * curveOffset;
  const cy = my + (dx / dist) * curveOffset;

  // 二次贝塞尔曲线在 t = 0.5 时的中点公式: B(0.5) = 0.25*P0 + 0.5*C + 0.25*P1
  return {
    x: 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x,
    y: 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y
  };
}

function calcIntersection(size: NodeSize, dx: number, dy: number): number {
  return Math.min(
    size.hw / (Math.abs(dx) || 1e-6),
    size.hh / (Math.abs(dy) || 1e-6)
  );
}

export function trimLineToNodeEdge(
  p1: Position,
  p2: Position,
  nodeType1: 'topic' | 'hub' | 'concept',
  nodeType2: 'topic' | 'hub' | 'concept'
): [Position, Position] {
  const size1 = NODE_SIZES[nodeType1];
  const size2 = NODE_SIZES[nodeType2];

  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  let offset1 = calcIntersection(size1, ux, uy) + (size1.gap || 10);
  let offset2 = calcIntersection(size2, ux, uy) + (size2.gap || 10);

  const maxAllowed = Math.max(0, dist - 40);
  if (offset1 + offset2 > maxAllowed) {
    const ratio = maxAllowed / (offset1 + offset2);
    offset1 *= ratio;
    offset2 *= ratio;
  }

  return [
    { x: p1.x + ux * offset1, y: p1.y + uy * offset1 },
    { x: p2.x - ux * offset2, y: p2.y - uy * offset2 }
  ];
}
