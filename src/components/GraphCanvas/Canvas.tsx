import React, { useRef, useState, useLayoutEffect, useEffect, useMemo, useCallback } from 'react';
import { useGraphStore } from '../../store/useGraphStore';
import { useGraphLayout } from '../../hooks/useGraphLayout';
import type { Edge } from '../../types/graph';
import { TopicNode } from './TopicNode';
import { DomainNode } from './DomainNode';
import { ConceptNode } from './ConceptNode';
import { SvgEdges } from './SvgEdges';
import { calcBezierCurve, trimLineToNodeEdge, calcQuadraticBezierMidpoint, adaptiveCurveOffset } from '../../utils/geometry';
import { ConnectRelationModal } from '../Modals/ConnectRelationModal';

interface CanvasProps {
  onZoomChange?: (pct: number) => void;
  onRegisterFit?: (fitFn: () => void) => void;
  onRegisterZoom?: (zoomFn: (factor: number) => void) => void;
}

export const Canvas: React.FC<CanvasProps> = ({
  onZoomChange,
  onRegisterFit,
  onRegisterZoom
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1000, h: 650 });

  const {
    currentBoard,
    expandedDomains,
    toggleDomain,
    selectedConceptId,
    setSelectedConceptId,
    pinnedPositions,
    setPinnedPosition,
    isConnectMode,
    connectStartNodeId,
    setConnectStartNodeId
  } = useGraphStore();

  const [connectTargetId, setConnectTargetId] = useState<string | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);

  const layoutPositions = useGraphLayout(expandedDomains, pinnedPositions);

  // 1. 动态监听容器尺寸
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setSize({ w: rect.width, h: rect.height });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);



  const [userTransform, setUserTransform] = useState<{
    z: number;
    tx: number;
    ty: number;
  }>({ z: 1, tx: 0, ty: 0 });

  // 仅在画板 ID 切换时初始化视角居中
  useEffect(() => {
    if (!currentBoard) return;
    setUserTransform({
      z: 1,
      tx: size.w / 2 - 1400,
      ty: size.h / 2 - 980
    });
  }, [currentBoard?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeTransformRef = useRef(userTransform);
  activeTransformRef.current = userTransform;

  useEffect(() => {
    if (onZoomChange) {
      onZoomChange(Math.round(userTransform.z * 100));
    }
  }, [userTransform.z, onZoomChange]);

  const fitView = useCallback(() => {
    setUserTransform({
      z: 1,
      tx: size.w / 2 - 1400,
      ty: size.h / 2 - 980
    });
  }, [size.w, size.h]);

  const applyZoom = useCallback((factor: number, originX?: number, originY?: number) => {
    const cur = activeTransformRef.current;
    const targetX = originX ?? size.w / 2;
    const targetY = originY ?? size.h / 2;

    const newZ = Math.max(0.2, Math.min(3.0, cur.z * factor));
    const worldX = (targetX - cur.tx) / cur.z;
    const worldY = (targetY - cur.ty) / cur.z;

    setUserTransform({
      z: newZ,
      tx: targetX - worldX * newZ,
      ty: targetY - worldY * newZ
    });
  }, [size.w, size.h]);

  useEffect(() => {
    if (onRegisterFit) {
      onRegisterFit(fitView);
    }
    if (onRegisterZoom) {
      onRegisterZoom((factor) => applyZoom(factor));
    }
  }, [onRegisterFit, onRegisterZoom, fitView, applyZoom]);

  // 3. 滚轮平滑缩放
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      applyZoom(factor, cursorX, cursorY);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [applyZoom]);

  // 4. 拖拽与点击处理
  const dragNodeRef = useRef<{
    id: string;
    type: string;
    startX: number;
    startY: number;
    lastWorldX: number;
    lastWorldY: number;
    moved: boolean;
  } | null>(null);

  const dragCanvasRef = useRef<{
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
    startZ: number;
    moved: boolean;
  } | null>(null);

  // 性能优化：拖拽节点时用 rAF 合并同一帧内的多次 pointermove，
  // 避免每秒 60+ 次 setPinnedPosition 触发全量布局重算。
  const dragRafIdRef = useRef<number | null>(null);
  const pendingDragPosRef = useRef<{ id: string; x: number; y: number } | null>(null);

  const flushDragPosition = useCallback(() => {
    dragRafIdRef.current = null;
    const p = pendingDragPosRef.current;
    if (p) {
      pendingDragPosRef.current = null;
      setPinnedPosition(p.id, p.x, p.y);
    }
  }, [setPinnedPosition]);

  const scheduleDragPosition = useCallback((id: string, x: number, y: number) => {
    pendingDragPosRef.current = { id, x, y };
    if (dragRafIdRef.current == null) {
      dragRafIdRef.current = requestAnimationFrame(flushDragPosition);
    }
  }, [flushDragPosition]);

  useEffect(() => {
    return () => {
      if (dragRafIdRef.current != null) {
        cancelAnimationFrame(dragRafIdRef.current);
        dragRafIdRef.current = null;
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const nodeEl = (e.target as HTMLElement).closest('[data-node-id]') as HTMLElement;

    setUserTransform({ ...activeTransformRef.current });

    if (nodeEl && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const cur = activeTransformRef.current;
      const worldX = (e.clientX - rect.left - cur.tx) / cur.z;
      const worldY = (e.clientY - rect.top - cur.ty) / cur.z;

      dragNodeRef.current = {
        id: nodeEl.dataset.nodeId!,
        type: nodeEl.dataset.nodeType!,
        startX: e.clientX,
        startY: e.clientY,
        lastWorldX: worldX,
        lastWorldY: worldY,
        moved: false
      };
    } else {
      const cur = activeTransformRef.current;
      dragCanvasRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startTx: cur.tx,
        startTy: cur.ty,
        startZ: cur.z,
        moved: false
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragNodeRef.current) {
      const dx = e.clientX - dragNodeRef.current.startX;
      const dy = e.clientY - dragNodeRef.current.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragNodeRef.current.moved = true;
      }
      if (dragNodeRef.current.moved && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const cur = activeTransformRef.current;
        const worldX = (e.clientX - rect.left - cur.tx) / cur.z;
        const worldY = (e.clientY - rect.top - cur.ty) / cur.z;

        // 用 rAF 合并同一帧内的多次 move，避免高频 setPinnedPosition
        scheduleDragPosition(dragNodeRef.current.id, worldX, worldY);
      }
      return;
    }

    if (dragCanvasRef.current) {
      const dx = e.clientX - dragCanvasRef.current.startX;
      const dy = e.clientY - dragCanvasRef.current.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragCanvasRef.current.moved = true;
      }
      const start = dragCanvasRef.current;
      setUserTransform({
        z: start.startZ,
        tx: start.startTx + dx,
        ty: start.startTy + dy
      });
    }
  };

  const handlePointerUp = () => {
    if (dragNodeRef.current) {
      // 拖拽结束：立即提交最后一帧的位置，避免 rAF 延迟导致松手位置丢失
      if (dragRafIdRef.current != null) {
        cancelAnimationFrame(dragRafIdRef.current);
        dragRafIdRef.current = null;
        const p = pendingDragPosRef.current;
        if (p) {
          pendingDragPosRef.current = null;
          setPinnedPosition(p.id, p.x, p.y);
        }
      }
      if (!dragNodeRef.current.moved) {
        const { id, type } = dragNodeRef.current;
        if (type === 'hub') {
          toggleDomain(id.replace('__dom__', ''));
        } else if (type === 'concept') {
          if (isConnectMode) {
            // 连线交互模式
            if (!connectStartNodeId) {
              setConnectStartNodeId(id);
            } else if (connectStartNodeId !== id) {
              setConnectTargetId(id);
              setIsConnectModalOpen(true);
            }
          } else {
            setSelectedConceptId(id);
          }
        }
      }
      dragNodeRef.current = null;
      return;
    }

    if (dragCanvasRef.current) {
      dragCanvasRef.current = null;
    }
  };

  // 5. 组装图谱边 (Edges) 数组 (包括画板中的自定义连线)
  const edges = useMemo(() => {
    const edgeList: Edge[] = [];
    const topicPos = layoutPositions.__topic__;
    if (!topicPos || !currentBoard) return edgeList;

    const domains = currentBoard.domains || [];
    const nodes = currentBoard.nodes || [];
    const customEdges = currentBoard.edges || [];

    // A. 根节点 -> 9 个能力域 Hub
    domains.forEach((domain) => {
      const hubKey = '__dom__' + domain;
      const hubPos = layoutPositions[hubKey];
      if (hubPos) {
        const [p1, p2] = trimLineToNodeEdge(topicPos, hubPos, 'topic', 'hub');
        edgeList.push({
          key: 's' + domain,
          d: calcBezierCurve(p1, p2, adaptiveCurveOffset(p1, p2)),
          stroke: 'var(--line)',
          w: 1.2,
          op: 0.35,
          dash: '5 5',
          marker: 'g',
          flow: true
        });
      }
    });

    // B. 能力域 Hub -> 展开的 Concept 节点 (及其多级递归子节点)
    // 同源扇形展开：同一个父节点发出的多条父子边按出边索引分配曲率偏移，
    // 中间边接近直线，两侧边弯开，像树枝自然张开。
    let drawIndex = 0;
    const expandedList = Array.from(expandedDomains || []);
    const FAN_SPREAD = 18; // 每条出边之间的曲率偏移步进

    // 统计每个父节点的出边索引
    const parentOutIndex: Record<string, number> = {};

    expandedList.forEach((domain) => {
      const hubKey = '__dom__' + domain;
      const hubPos = layoutPositions[hubKey];
      if (!hubPos) return;

      const conceptsInDom = nodes.filter((c) => c.domain === domain);

      conceptsInDom.forEach((concept) => {
        const conceptPos = layoutPositions[concept.id];
        if (!conceptPos) return;

        const isSelected = selectedConceptId === concept.id;

        if (concept.parentId) {
          const parentPos = layoutPositions[concept.parentId];
          if (parentPos) {
            const [p1, p2] = trimLineToNodeEdge(parentPos, conceptPos, 'concept', 'concept');
            // 同源扇形展开
            const parentKey = concept.parentId;
            const idx = parentOutIndex[parentKey] || 0;
            parentOutIndex[parentKey] = idx + 1;
            // 计算该父节点总出边数（用于居中）
            const totalSiblings = conceptsInDom.filter((c) => c.parentId === parentKey).length;
            const fanOffset = (idx - (totalSiblings - 1) / 2) * FAN_SPREAD;
            const baseCurve = adaptiveCurveOffset(p1, p2);
            edgeList.push({
              key: 'tree-' + concept.id,
              d: calcBezierCurve(p1, p2, baseCurve * 0.5 + fanOffset),
              stroke: 'var(--accent)',
              w: isSelected ? 1.9 : 1.15,
              op: isSelected ? 1 : 0.65,
              glow: isSelected ? 5 : 2.5,
              marker: 'a',
              draw: drawIndex++,
              flow: true
            });
          }
        } else {
          const [p1, p2] = trimLineToNodeEdge(hubPos, conceptPos, 'hub', 'concept');
          // 同源扇形展开：Hub -> 根概念
          const idx = parentOutIndex[hubKey] || 0;
          parentOutIndex[hubKey] = idx + 1;
          const totalSiblings = conceptsInDom.filter((c) => !c.parentId).length;
          const fanOffset = (idx - (totalSiblings - 1) / 2) * FAN_SPREAD;
          const baseCurve = adaptiveCurveOffset(p1, p2);
          edgeList.push({
            key: 'm' + concept.id,
            d: calcBezierCurve(p1, p2, baseCurve * 0.5 + fanOffset),
            stroke: 'var(--accent)',
            w: isSelected ? 1.9 : 1.15,
            op: isSelected ? 1 : 0.62,
            glow: isSelected ? 5 : 2.5,
            marker: 'a',
            draw: drawIndex++,
            flow: true
          });
        }
      });
    });

    // C. 渲染画板中的所有自定义连线 (`customEdges`)
    const pairCounts: Record<string, number> = {};

    customEdges.forEach((cEdge) => {
      const posA = layoutPositions[cEdge.fromNodeId];
      const posB = layoutPositions[cEdge.toNodeId];
      if (!posA || !posB) return;

      const isSelected =
        selectedConceptId === cEdge.fromNodeId ||
        selectedConceptId === cEdge.toNodeId;

      const hasSelection = !!selectedConceptId;
      const opacity = hasSelection ? (isSelected ? 1 : 0.18) : 0.85;

      // 动态交替曲率计算：消除平行/双向交叉连线重叠
      const pairKey =
        cEdge.fromNodeId < cEdge.toNodeId
          ? `${cEdge.fromNodeId}::${cEdge.toNodeId}`
          : `${cEdge.toNodeId}::${cEdge.fromNodeId}`;

      const pairIdx = pairCounts[pairKey] || 0;
      pairCounts[pairKey] = pairIdx + 1;

      const isReverse = cEdge.fromNodeId > cEdge.toNodeId;
      const directionMultiplier = pairIdx % 2 === 0 ? 1 : -1;
      const baseCurvature = 22 + Math.floor(pairIdx / 2) * 26;
      const curveOffset = (isReverse ? -1 : 1) * directionMultiplier * baseCurvature;

      const [p1, p2] = trimLineToNodeEdge(posA, posB, 'concept', 'concept');
      const midPos = calcQuadraticBezierMidpoint(p1, p2, curveOffset);

      let strokeColor = 'var(--edge-strong)';
      let labelText = cEdge.label;
      let isDashed = false;
      let hasArrow = true;

      switch (cEdge.relationType) {
        case 'prerequisite':
        case 'depends_on':
          strokeColor = 'var(--accent)';
          labelText = labelText || '依赖';
          break;
        case 'calls':
          strokeColor = 'var(--dom-sky)';
          labelText = labelText || '调用';
          isDashed = true;
          break;
        case 'implements':
          strokeColor = 'var(--dom-violet)';
          labelText = labelText || '实现';
          isDashed = true;
          break;
        case 'application':
          strokeColor = 'var(--dom-emerald)';
          labelText = labelText || '应用';
          break;
        case 'related':
        default:
          strokeColor = 'var(--edge-strong)';
          labelText = labelText || '相关';
          isDashed = true;
          hasArrow = false;
          break;
      }

      edgeList.push({
        key: cEdge.id,
        d: calcBezierCurve(p1, p2, curveOffset),
        stroke: strokeColor,
        w: isSelected ? 2.2 : 1.35,
        op: opacity,
        dash: isDashed ? '5 4' : undefined,
        glow: isSelected ? 5.5 : undefined,
        marker: hasArrow ? 'a' : undefined,
        flow: true,
        label: labelText,
        labelPos: midPos
      });
    });

    return edgeList;
  }, [layoutPositions, expandedDomains, selectedConceptId, currentBoard]);

  return (
    <>
      <div
        id="graph-canvas-root"
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative flex-1 overflow-hidden select-none"
        style={{
          background: 'var(--bg)',
          backgroundImage: 'radial-gradient(circle, var(--dot) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          cursor: isConnectMode ? 'crosshair' : 'grab'
        }}
      >
        {/* 缩放/平移 Transform 挂载容器 */}
        <div
          style={{
            transformOrigin: '0 0',
            transform: `translate(${userTransform.tx}px, ${userTransform.ty}px) scale(${userTransform.z})`,
            position: 'absolute',
            inset: 0,
            pointerEvents: 'auto'
          }}
        >
          {/* SVG 连线网络 */}
          <SvgEdges edges={edges} />

          {/* 中央 Topic 根节点 */}
          {layoutPositions.__topic__ && (
            <TopicNode pos={layoutPositions.__topic__} />
          )}

          {/* 能力域 Hub 节点 */}
          {(currentBoard?.domains || []).map((domain) => {
            const domKey = '__dom__' + domain;
            const pos = layoutPositions[domKey];
            if (!pos) return null;
            const isOpen = expandedDomains instanceof Set ? expandedDomains.has(domain) : Array.isArray(expandedDomains) ? (expandedDomains as any).includes(domain) : false;
            return (
              <DomainNode
                key={domKey}
                domain={domain}
                pos={pos}
                isOpen={isOpen}
              />
            );
          })}

          {/* 展开的概念节点 */}
          {(currentBoard?.nodes || []).map((concept) => {
            const isExpanded = expandedDomains instanceof Set ? expandedDomains.has(concept.domain) : Array.isArray(expandedDomains) ? (expandedDomains as any).includes(concept.domain) : false;
            if (!isExpanded) return null;
            const pos = layoutPositions[concept.id];
            if (!pos) return null;
            return (
              <ConceptNode
                key={concept.id}
                concept={concept as any}
                pos={pos}
                isSelected={
                  selectedConceptId === concept.id ||
                  connectStartNodeId === concept.id
                }
              />
            );
          })}
        </div>
      </div>

      {/* 建立连线 Modal 弹窗 */}
      <ConnectRelationModal
        fromNodeId={connectStartNodeId}
        toNodeId={connectTargetId}
        isOpen={isConnectModalOpen}
        onClose={() => {
          setIsConnectModalOpen(false);
          setConnectTargetId(null);
        }}
      />
    </>
  );
};
