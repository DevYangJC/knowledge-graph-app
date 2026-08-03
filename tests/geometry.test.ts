import { describe, it, expect } from 'vitest';
import {
  calcBezierCurve,
  calcQuadraticBezierMidpoint,
  trimLineToNodeEdge
} from '../src/utils/geometry';

describe('Geometry Utilities', () => {
  it('calcBezierCurve returns valid quadratic bezier SVG path', () => {
    const p1 = { x: 0, y: 0 };
    const p2 = { x: 100, y: 100 };
    const path = calcBezierCurve(p1, p2, 20);

    expect(path).toContain('M0 0 Q');
    expect(path).toContain('100 100');
  });

  it('calcQuadraticBezierMidpoint correctly computes curve midpoint', () => {
    const p1 = { x: 0, y: 0 };
    const p2 = { x: 100, y: 0 };
    const mid = calcQuadraticBezierMidpoint(p1, p2, 0);

    expect(mid.x).toBeCloseTo(50);
    expect(mid.y).toBeCloseTo(0);
  });

  it('trimLineToNodeEdge calculates trimmed endpoints outside node bounding boxes', () => {
    const p1 = { x: 0, y: 0 };
    const p2 = { x: 500, y: 0 };
    const [start, end] = trimLineToNodeEdge(p1, p2, 'topic', 'concept');

    expect(start.x).toBeGreaterThan(p1.x);
    expect(end.x).toBeLessThan(p2.x);
  });
});
