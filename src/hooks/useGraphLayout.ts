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
  hub: { hw: 92, hh: 30 },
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

function relaxPositions(
  initialPos: Record<string, Position>,
  activeIds: string[],
  pinnedIds: Set<string>
): Record<string, Position> {
  const currentPos: Record<string, Position> = {};
  const targetPos: Record<string, Position> = {};

  activeIds.forEach((id) => {
    currentPos[id] = { ...initialPos[id] };
    targetPos[id] = { ...initialPos[id] };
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

        // If nodes are at exact same coordinates, add jitter to resolve direction
        if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
          dx = (i % 2 === 0 ? 1 : -1) * (10 + (i * 7) % 20);
          dy = (j % 2 === 0 ? 1 : -1) * (10 + (j * 7) % 20);
        }

        const overlapX = sizeA.hw + sizeB.hw + 24 - Math.abs(dx);
        const overlapY = sizeA.hh + sizeB.hh + 24 - Math.abs(dy);

        if (overlapX <= 0 || overlapY <= 0) continue;
        moved = true;

        const isPinnedA = pinnedIds.has(idA);
        const isPinnedB = pinnedIds.has(idB);

        if (isPinnedA && isPinnedB) {
          // If both are pinned but overlap heavily, separate posB slightly along Y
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

  for (let step = 0; step < 180; step++) {
    activeIds.forEach((id) => {
      if (!pinnedIds.has(id)) {
        currentPos[id].x += (targetPos[id].x - currentPos[id].x) * 0.06;
        currentPos[id].y += (targetPos[id].y - currentPos[id].y) * 0.06;
      }
    });
    separateOverlaps();
    enforcePinned();
  }

  for (let step = 0; step < 50 && separateOverlaps(); step++) {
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

    // 1. 排布能力域 Hub 节点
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

    // 2. 排布展开的概念节点 (智能匹配左右方向 + 递归树级分流)
    domains.forEach((domain) => {
      if (!isDomainExpanded(domain)) return;
      const domKey = '__dom__' + domain;
      const hubPos = rawPos[domKey];
      const domainConcepts = nodes.filter((c) => c.domain === domain);

      // 区分根概念与子概念
      const rootConcepts = domainConcepts.filter((c) => !c.parentId);
      const isRightSide = hubPos.x >= CENTER_X;
      const direction = isRightSide ? 1 : -1;
      const startX = hubPos.x + direction * 262;
      const startY = hubPos.y - ((rootConcepts.length - 1) / 2) * 86;

      rootConcepts.forEach((concept, rIdx) => {
        rawPos[concept.id] = {
          x: startX,
          y: startY + rIdx * 86
        };
      });

      // 排布带 parentId 的多级深层节点 (按 parentId 展开并分散 Y 坐标)
      const childConcepts = domainConcepts.filter((c) => c.parentId);
      // Group by parentId
      const childrenByParent: Record<string, typeof childConcepts> = {};
      childConcepts.forEach((c) => {
        if (c.parentId) {
          if (!childrenByParent[c.parentId]) childrenByParent[c.parentId] = [];
          childrenByParent[c.parentId].push(c);
        }
      });

      Object.entries(childrenByParent).forEach(([parentId, children]) => {
        const parentP = rawPos[parentId] || hubPos;
        const parentDir = parentP.x >= CENTER_X ? 1 : -1;
        const subStartY = parentP.y - ((children.length - 1) / 2) * 80;

        children.forEach((child, cIdx) => {
          rawPos[child.id] = {
            x: parentP.x + parentDir * 240,
            y: subStartY + cIdx * 80
          };
        });
      });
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
