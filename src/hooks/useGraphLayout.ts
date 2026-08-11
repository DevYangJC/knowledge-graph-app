import { useMemo } from 'react';
import type { Position, NodeSize } from '../types/graph';
import { useGraphStore } from '../store/useGraphStore';

const CENTER_X = 1400;
const CENTER_Y = 980;
const RADIUS_X = 430;
const RADIUS_Y = 268;
const RAD = Math.PI / 180;

export const DOMAIN_COLORS = [
  'var(--dom-amber)',
  'var(--dom-coral)',
  'var(--dom-teal)',
  'var(--dom-gold)',
  'var(--dom-pink)',
  'var(--dom-violet)',
  'var(--dom-sky)',
  'var(--dom-sage)',
  'var(--dom-clay)'
];

export const DOMAIN_ICONS = [
  'compass',
  'search',
  'folder',
  'layers',
  'alert',
  'grid',
  'tree',
  'cpu',
  'queue'
];

export function getDomainColor(domainName: string): string {
  const { currentBoard } = useGraphStore.getState();
  const domains = currentBoard?.domains || [];
  const idx = domains.indexOf(domainName);
  return idx < 0 ? DOMAIN_COLORS[0] : DOMAIN_COLORS[idx % DOMAIN_COLORS.length];
}

export function getDomainIcon(domainName: string): string {
  const { currentBoard } = useGraphStore.getState();
  const domains = currentBoard?.domains || [];
  const idx = domains.indexOf(domainName);
  return idx < 0 ? DOMAIN_ICONS[0] : DOMAIN_ICONS[idx % DOMAIN_ICONS.length];
}

const NODE_SIZES: Record<string, NodeSize> = {
  topic: { hw: 155, hh: 62 },
  hub: { hw: 130, hh: 32 },
  concept: { hw: 105, hh: 32 }
};

function getNodeSize(id: string): NodeSize {
  if (id === '__topic__') return NODE_SIZES.topic;
  if (id.startsWith('__dom__')) return NODE_SIZES.hub;
  return NODE_SIZES.concept;
}

function calcDomainAngle(index: number, total: number): number {
  return (-90 + (index * 360) / (total || 1)) * RAD;
}

// 递归子树布局所需常量
const COL_GAP = 250; // 每深一层 X 方向增量
const SIBLING_GAP = 16; // 不同子树之间的额外 Y 间距

interface SubtreeBox {
  // 子树占据的相对区域：以根节点为原点
  width: number;
  height: number;
}

/**
 * 计算指定根节点的子树高度（用于预分配垂直空间）。
 * 返回该子树需要的总高度（像素）。
 */
function computeSubtreeHeight(
  nodeId: string,
  childrenMap: Record<string, string[]>,
  memo: Record<string, SubtreeBox>
): SubtreeBox {
  if (memo[nodeId]) return memo[nodeId];

  const children = childrenMap[nodeId] || [];
  if (children.length === 0) {
    const size = getNodeSize(nodeId);
    const box: SubtreeBox = { width: 0, height: size.hh * 2 };
    memo[nodeId] = box;
    return box;
  }

  let totalHeight = 0;
  let maxChildWidth = 0;
  children.forEach((childId) => {
    const childBox = computeSubtreeHeight(childId, childrenMap, memo);
    totalHeight += childBox.height + SIBLING_GAP;
    if (childBox.width > maxChildWidth) maxChildWidth = childBox.width;
  });
  // 减去最后多余的 SIBLING_GAP
  totalHeight -= SIBLING_GAP;
  if (totalHeight < getNodeSize(nodeId).hh * 2) {
    totalHeight = getNodeSize(nodeId).hh * 2;
  }

  const box: SubtreeBox = { width: COL_GAP + maxChildWidth, height: totalHeight };
  memo[nodeId] = box;
  return box;
}

/**
 * 递归布局子树：给定根节点位置，递归放置所有后代节点。
 * 返回该子树实际占用的垂直区间 [topY, bottomY]。
 */
function layoutSubtree(
  nodeId: string,
  rootPos: Position,
  direction: number,
  depth: number,
  childrenMap: Record<string, string[]>,
  subtreeBoxes: Record<string, SubtreeBox>,
  rawPos: Record<string, Position>
): void {
  const children = childrenMap[nodeId] || [];
  if (children.length === 0) return;

  const myBox = subtreeBoxes[nodeId];
  const centerY = rootPos.y;
  const topY = centerY - myBox.height / 2;

  let cursorY = topY;
  // 按子树高度从大到小排序（大子树先放，减少空间碎片）
  const sortedChildren = [...children].sort((a, b) => {
    return (subtreeBoxes[b]?.height || 0) - (subtreeBoxes[a]?.height || 0);
  });

  sortedChildren.forEach((childId) => {
    const childBox = subtreeBoxes[childId];
    const childHeight = childBox.height;
    const childY = cursorY + childHeight / 2;
    const childX = rootPos.x + direction * COL_GAP;

    rawPos[childId] = { x: childX, y: childY };
    layoutSubtree(childId, { x: childX, y: childY }, direction, depth + 1, childrenMap, subtreeBoxes, rawPos);

    cursorY += childHeight + SIBLING_GAP;
  });
}

/**
 * relaxPositions：从 O(n²) 力导向布局降级为轻微微调。
 * 因为递归子树布局已保证初始不重叠，这里只做少量迭代修正边界情况。
 */
function relaxPositions(
  initialPos: Record<string, Position>,
  activeIds: string[],
  pinnedIds: Set<string>
): Record<string, Position> {
  const currentPos: Record<string, Position> = {};

  activeIds.forEach((id) => {
    currentPos[id] = { ...initialPos[id] };
  });

  const separateOverlaps = () => {
    let moved = false;
    for (let i = 0; i < activeIds.length; i++) {
      for (let j = i + 1; j < activeIds.length; j++) {
        const idA = activeIds[i];
        const idB = activeIds[j];
        const posA = currentPos[idA];
        const posB = currentPos[idB];
        const sizeA = getNodeSize(idA);
        const sizeB = getNodeSize(idB);

        let dx = posA.x - posB.x;
        let dy = posA.y - posB.y;

        if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
          dx = (i % 2 === 0 ? 1 : -1) * (10 + (i * 7) % 20);
          dy = (j % 2 === 0 ? 1 : -1) * (10 + (j * 7) % 20);
        }

        const overlapX = sizeA.hw + sizeB.hw + 32 - Math.abs(dx);
        const overlapY = sizeA.hh + sizeB.hh + 32 - Math.abs(dy);

        if (overlapX <= 0 || overlapY <= 0) continue;
        moved = true;

        const isPinnedA = pinnedIds.has(idA);
        const isPinnedB = pinnedIds.has(idB);

        if (isPinnedA && isPinnedB) {
          posB.y += overlapY + 12;
          continue;
        }

        if (overlapX < overlapY) {
          const sign = dx < 0 ? -1 : 1;
          if (isPinnedA) {
            posB.x -= sign * overlapX;
          } else if (isPinnedB) {
            posA.x += sign * overlapX;
          } else {
            posA.x += (sign * overlapX) / 2;
            posB.x -= (sign * overlapX) / 2;
          }
        } else {
          const sign = dy < 0 ? -1 : 1;
          if (isPinnedA) {
            posB.y -= sign * overlapY;
          } else if (isPinnedB) {
            posA.y += sign * overlapY;
          } else {
            posA.y += (sign * overlapY) / 2;
            posB.y -= (sign * overlapY) / 2;
          }
        }
      }
    }
    return moved;
  };

  const enforcePinned = () => {
    activeIds.forEach((id) => {
      if (pinnedIds.has(id)) {
        currentPos[id].x = initialPos[id].x;
        currentPos[id].y = initialPos[id].y;
      }
    });
  };

  // 降级为微调：40 次松弛 + 10 次强制分离
  for (let step = 0; step < 40; step++) {
    separateOverlaps();
    enforcePinned();
  }

  for (let step = 0; step < 10 && separateOverlaps(); step++) {
    enforcePinned();
  }

  return currentPos;
}

export function useGraphLayout(
  expandedDomains: Set<string>,
  pinnedPositions: Record<string, Position>
) {
  const { currentBoard } = useGraphStore();

  return useMemo(() => {
    const domains = currentBoard?.domains || [];
    const nodes = currentBoard?.nodes || [];

    const rawPos: Record<string, Position> = {
      __topic__: { x: CENTER_X, y: CENTER_Y }
    };

    // 1. 排布能力域 Hub 节点（圆环）
    domains.forEach((domain, idx) => {
      const angle = calcDomainAngle(idx, domains.length);
      const domKey = '__dom__' + domain;
      rawPos[domKey] = {
        x: CENTER_X + RADIUS_X * Math.cos(angle),
        y: CENTER_Y + RADIUS_Y * Math.sin(angle)
      };
    });

    // 覆盖钉住的位置
    domains.forEach((domain) => {
      const domKey = '__dom__' + domain;
      if (pinnedPositions[domKey]) {
        rawPos[domKey] = { ...pinnedPositions[domKey] };
      }
    });

    const isDomainExpanded = (domain: string) => {
      if (!expandedDomains) return false;
      if (expandedDomains instanceof Set) return expandedDomains.has(domain);
      if (Array.isArray(expandedDomains)) return (expandedDomains as string[]).includes(domain);
      return false;
    };

    // 2. 递归子树布局：对每个展开的 domain，构建以 Hub 为根的子树
    domains.forEach((domain) => {
      if (!isDomainExpanded(domain)) return;
      const domKey = '__dom__' + domain;
      const hubPos = rawPos[domKey];
      const domainConcepts = nodes.filter((c) => c.domain === domain);

      // 构建 children 映射：Hub 的子节点 = 根概念（无 parentId 的概念节点）
      // 概念节点的子节点 = parentId 指向它的概念节点
      const childrenMap: Record<string, string[]> = {};
      domainConcepts.forEach((c) => {
        const parentKey = c.parentId || domKey;
        if (!childrenMap[parentKey]) childrenMap[parentKey] = [];
        childrenMap[parentKey].push(c.id);
      });

      // 预计算所有子树包围盒
      const subtreeBoxes: Record<string, SubtreeBox> = {};
      // Hub 本身的子树
      computeSubtreeHeight(domKey, childrenMap, subtreeBoxes);

      // 决定子树展开方向：Hub 在 Topic 右侧则向右展开，左侧则向左
      const direction = hubPos.x >= CENTER_X ? 1 : -1;

      // 递归布局 Hub 的子树
      layoutSubtree(domKey, hubPos, direction, 1, childrenMap, subtreeBoxes, rawPos);
    });

    // 3. 构建活跃节点与 Pin 列表
    const activeIds: string[] = ['__topic__'];
    domains.forEach((domain) => {
      activeIds.push('__dom__' + domain);
    });

    nodes.forEach((concept) => {
      if (isDomainExpanded(concept.domain)) {
        activeIds.push(concept.id);
      }
    });

    const pinnedIds = new Set<string>(['__topic__']);
    Object.entries(pinnedPositions).forEach(([id, pos]) => {
      if (activeIds.includes(id)) {
        rawPos[id] = { ...pos };
        pinnedIds.add(id);
      }
    });

    return relaxPositions(rawPos, activeIds, pinnedIds);
  }, [expandedDomains, pinnedPositions, currentBoard?.domains, currentBoard?.nodes]);
}
