import type { Board } from '../types/graph';

export function exportBoardToHtml(board: Board, theme: string = 'panda') {
  // 100% 纯静态单文件独立 HTML，无需任何 ES Module 或外部网络请求
  // 完美支持 file:///E:/... 本地文件协议直接双击打开
  const finalHtml = generateFullFidelityStandaloneHtml(board, theme);

  const blob = new Blob([finalHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${board.name || board.topic || 'knowledge-graph'}.html`;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * 100% 高保真离线 HTML 生成器
 * 兼容 file:///... 本地零 Server 双击直接运行
 * 包含节点切边裁剪 (trimLine)、二次贝塞尔曲线 (calcBezierCurve)、SVG 虚线流光 (anim-flow)、Marker 箭头与中点 Label 胶囊
 */
function generateFullFidelityStandaloneHtml(board: Board, theme: string): string {
  const boardJson = JSON.stringify(board, null, 2);

  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="${theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(board.name || board.topic || '知识图谱')} - 100% 高保真离线版</title>
  <style>
    :root, html[data-theme="panda"] {
      --bg: #292a2b; --bar-bg: #1e1f20; --ink: #e6e6e6; --ink-soft: #cdcdcd;
      --muted: #818892; --line: #3e424a; --accent: #ffb86c; --link: #6fc1ff;
      --card-bg: #303233; --card-border: #3e424a; --edge-strong: #9298a0;
      --node-dim-bg: rgba(44, 46, 47, 0.75); --seg-ink: #1e1f20;
      --dom-amber: #ffb86c; --dom-coral: #ff9e7a; --dom-teal: #5fd4c4;
      --dom-gold: #f2c94c; --dom-pink: #ff9ec4; --dom-violet: #b79bff;
      --dom-sky: #6fc1ff; --dom-sage: #8adf7e; --dom-clay: #f0a06a;
      --dom-emerald: #10b981;
      --font-body: "Open Sans", "Noto Sans SC", system-ui, sans-serif;
      --font-mono: "JetBrains Mono", Consolas, monospace;
    }
    html[data-theme="jetbrains"] {
      --bg: #191a1c; --bar-bg: #151618; --ink: #dfe1e5; --ink-soft: #bcbec3;
      --muted: #9ea0a8; --line: #393b40; --accent: #3574f0; --link: #57a8f5;
      --card-bg: #1e1f22; --card-border: #42454a; --edge-strong: #7b7f88;
      --node-dim-bg: rgba(30, 31, 34, 0.75); --seg-ink: #ffffff;
      --dom-amber: #edae63; --dom-coral: #f0876a; --dom-teal: #4fd0be;
      --dom-gold: #e8c450; --dom-pink: #f090c0; --dom-violet: #ad8ff5;
      --dom-sky: #57a8f5; --dom-sage: #86db78; --dom-clay: #f09b66;
      --dom-emerald: #10b981;
      --font-body: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      --font-mono: "JetBrains Mono", Consolas, monospace;
    }
    html[data-theme="claude"] {
      --bg: #faf9f5; --bar-bg: #f3f1ea; --ink: #141413; --ink-soft: #3d3d3a;
      --muted: #73726c; --line: rgba(31, 30, 29, 0.18); --accent: #d97757; --link: #141413;
      --card-bg: #fffefb; --card-border: rgba(31, 30, 29, 0.18); --edge-strong: #8a8272;
      --node-dim-bg: rgba(255, 254, 251, 0.85); --seg-ink: #fffefb;
      --dom-amber: #c2803a; --dom-coral: #c8553d; --dom-teal: #2e8b7f;
      --dom-gold: #a9822b; --dom-pink: #bd5a83; --dom-violet: #7a5bbf;
      --dom-sky: #3a6ea5; --dom-sage: #5f8f3f; --dom-clay: #a06440;
      --dom-emerald: #059669;
      --font-body: "Georgia", serif; --font-mono: "JetBrains Mono", monospace;
    }

    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 0; background-color: var(--bg); color: var(--ink);
      font-family: var(--font-body); overflow: hidden; user-select: none;
      height: 100vh; width: 100vw; display: flex; flex-direction: column;
    }

    header {
      height: 58px; background: var(--bar-bg); border-bottom: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 24px; z-index: 20; shrink: 0;
    }
    .brand-title { font-weight: 700; font-size: 17px; color: var(--ink); display: flex; align-items: center; gap: 8px; }
    .badge { background: color-mix(in srgb, var(--accent) 20%, transparent); color: var(--accent); padding: 2px 8px; border-radius: 99px; font-size: 12px; font-weight: 600; }

    .theme-btn {
      background: var(--card-bg); border: 1px solid var(--line); color: var(--ink);
      padding: 5px 12px; border-radius: 8px; font-size: 13px; cursor: pointer; transition: all 0.2s;
    }
    .theme-btn:hover { border-color: var(--accent); }

    .main-container { flex: 1; display: flex; overflow: hidden; position: relative; }
    #canvas-root {
      flex: 1; height: 100%; position: relative; overflow: hidden;
      background-image: radial-gradient(circle, rgba(232,232,232,0.12) 1px, transparent 1px);
      background-size: 24px 24px; cursor: grab;
    }
    #viewport { position: absolute; inset: 0; transform-origin: 0 0; }

    svg#svg-layer { position: absolute; width: 4000px; height: 3000px; left: 0; top: 0; pointer-events: none; overflow: visible; }

    /* SVG 连线流动光效动画 */
    @keyframes flow-dash {
      0% { stroke-dashoffset: 21px; }
      100% { stroke-dashoffset: 0px; }
    }
    .anim-flow { animation: 1.2s linear infinite flow-dash; }

    .node-topic {
      position: absolute; transform: translate(-50%, -50%);
      width: 300px; padding: 20px 24px; border-radius: 10px; background: var(--card-bg);
      border: 1.5px solid var(--accent);
      box-shadow: 0 0 35px color-mix(in srgb, var(--accent) 25%, transparent);
      cursor: grab; white-space: nowrap; z-index: 10;
    }

    .node-hub {
      position: absolute; transform: translate(-50%, -50%);
      padding: 12px 18px; border-radius: 12px; background: var(--card-bg);
      cursor: grab; white-space: nowrap; z-index: 10;
      box-shadow: 0 4px 14px rgba(0,0,0,0.35); transition: transform 0.2s;
      display: flex; align-items: center; gap: 10px;
    }
    .node-hub:hover { transform: translate(-50%, -50%) translateY(-2px); }

    .node-concept {
      position: absolute; transform: translate(-50%, -50%);
      width: 190px; padding: 9px 13px; border-radius: 8px;
      background: var(--node-dim-bg); border: 1px solid var(--line);
      cursor: pointer; z-index: 10; transition: all 0.2s;
      display: flex; align-items: center; gap: 10px;
    }
    .node-concept:hover { border-color: var(--accent); transform: translate(-50%, -50%) translateY(-2px); }
    .node-concept.selected { background: var(--card-bg); border: 2px solid var(--accent); box-shadow: 0 0 22px color-mix(in srgb, var(--accent) 45%, transparent); }

    .sidebar {
      width: 400px; background: var(--card-bg); border-left: 1px solid var(--line);
      display: flex; flex-direction: column; padding: 24px; overflow-y: auto;
      transform: translateX(100%); transition: transform 0.3s cubic-bezier(0,0,0.2,1);
      position: absolute; right: 0; top: 0; bottom: 0; z-index: 30;
      box-shadow: -10px 0 30px rgba(0,0,0,0.35);
    }
    .sidebar.open { transform: translateX(0); }

    .zoom-controls {
      position: absolute; right: 24px; bottom: 24px;
      background: var(--card-bg); border: 1px solid var(--line);
      border-radius: 8px; display: flex; align-items: center; gap: 4px; padding: 4px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.2); z-index: 20;
    }
    .zoom-btn { background: transparent; border: none; color: var(--ink); width: 30px; height: 30px; border-radius: 6px; cursor: pointer; font-weight: bold; }
    .zoom-btn:hover { background: var(--line); }

    .legend-bar {
      position: absolute; left: 24px; bottom: 20px; z-index: 20;
      display: flex; align-items: center; gap: 18px; font-size: 12.5px; color: var(--muted);
      pointer-events: none; background: rgba(0,0,0,0.2); padding: 6px 14px; border-radius: 8px; backdrop-filter: blur(4px);
    }
    .legend-item { display: flex; align-items: center; gap: 6px; }
  </style>
</head>
<body>
  <header>
    <div class="brand-title">
      <span>⚡ ${escapeHtml(board.name || board.topic || '知识图谱')}</span>
      <span class="badge">高保真全动效静态版</span>
    </div>
    <div style="display: flex; gap: 8px;">
      <button class="theme-btn" onclick="setTheme('panda')">🐼 Panda</button>
      <button class="theme-btn" onclick="setTheme('jetbrains')">🚀 JetBrains</button>
      <button class="theme-btn" onclick="setTheme('claude')">🎨 Claude</button>
    </div>
  </header>

  <div class="main-container">
    <div id="canvas-root">
      <div id="viewport">
        <svg id="svg-layer">
          <defs>
            <marker id="marker-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
            </marker>
            <marker id="marker-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--dom-sky)" />
            </marker>
            <marker id="marker-violet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--dom-violet)" />
            </marker>
            <marker id="marker-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--dom-emerald)" />
            </marker>
            <marker id="marker-grey" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge-strong)" />
            </marker>
          </defs>
          <g id="edges-container"></g>
        </svg>
        <div id="nodes-container"></div>
      </div>

      <div class="legend-bar">
        <div class="legend-item"><svg width="28" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="var(--accent)" stroke-width="1.8"/><path d="M20 1l6 4-6 4z" fill="var(--accent)"/></svg> 前置依赖</div>
        <div class="legend-item"><svg width="28" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="var(--dom-sky)" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M20 1l6 4-6 4z" fill="var(--dom-sky)"/></svg> 数据调用</div>
        <div class="legend-item"><svg width="28" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="var(--dom-violet)" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M20 1l6 4-6 4z" fill="var(--dom-violet)"/></svg> 架构实现</div>
        <div class="legend-item"><svg width="28" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="var(--dom-emerald)" stroke-width="1.8"/><path d="M20 1l6 4-6 4z" fill="var(--dom-emerald)"/></svg> 应用落地</div>
      </div>

      <div class="zoom-controls">
        <button class="zoom-btn" onclick="zoomOut()">-</button>
        <span id="zoom-pct" style="font-size: 13px; font-family: var(--font-mono); padding: 0 4px;">100%</span>
        <button class="zoom-btn" onclick="zoomIn()">+</button>
        <button class="zoom-btn" style="width: auto; padding: 0 8px;" onclick="resetFit()">适应居中</button>
      </div>
    </div>

    <div id="sidebar" class="sidebar">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <h2 id="sb-title" style="margin: 0; font-size: 20px; font-family: var(--font-mono);"></h2>
        <button onclick="closeSidebar()" style="background: transparent; border: none; color: var(--muted); cursor: pointer; font-size: 20px;">✕</button>
      </div>
      <div id="sb-domain" style="font-size: 13px; color: var(--accent); margin-top: 8px; font-weight: 600;"></div>
      <div id="sb-desc" style="font-size: 14.5px; color: var(--ink-soft); margin-top: 16px; line-height: 1.6; background: var(--bg); padding: 14px; border-radius: 8px; border: 1px solid var(--line);"></div>
    </div>
  </div>

  <script>
    const BOARD = ${boardJson};

    const DOMAIN_COLORS = ['var(--dom-amber)', 'var(--dom-coral)', 'var(--dom-teal)', 'var(--dom-gold)', 'var(--dom-pink)', 'var(--dom-violet)', 'var(--dom-sky)', 'var(--dom-sage)', 'var(--dom-clay)'];
    function getDomainColor(domain) {
      const idx = (BOARD.domains || []).indexOf(domain);
      return idx < 0 ? DOMAIN_COLORS[0] : DOMAIN_COLORS[idx % DOMAIN_COLORS.length];
    }

    let transform = { z: 1, tx: window.innerWidth / 2 - 1400, ty: window.innerHeight / 2 - 980 };
    let selectedId = null;

    function setTheme(t) { document.documentElement.setAttribute('data-theme', t); }

    function updateTransform() {
      const vp = document.getElementById('viewport');
      vp.style.transform = \`translate(\${transform.tx}px, \${transform.ty}px) scale(\${transform.z})\`;
      document.getElementById('zoom-pct').innerText = Math.round(transform.z * 100) + '%';
    }

    function zoomIn() { transform.z = Math.min(3, transform.z * 1.15); updateTransform(); }
    function zoomOut() { transform.z = Math.max(0.3, transform.z / 1.15); updateTransform(); }
    function resetFit() { transform = { z: 1, tx: window.innerWidth / 2 - 1400, ty: window.innerHeight / 2 - 980 }; updateTransform(); }

    // Canvas Dragging
    let isDraggingCanvas = false, startX = 0, startY = 0, startTx = 0, startTy = 0;
    const root = document.getElementById('canvas-root');

    root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.node-concept, .node-hub, .node-topic, .sidebar, .zoom-controls')) return;
      isDraggingCanvas = true; startX = e.clientX; startY = e.clientY;
      startTx = transform.tx; startTy = transform.ty;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDraggingCanvas) return;
      transform.tx = startTx + (e.clientX - startX);
      transform.ty = startTy + (e.clientY - startY);
      updateTransform();
    });

    window.addEventListener('pointerup', () => { isDraggingCanvas = false; });

    root.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      transform.z = Math.max(0.3, Math.min(3, transform.z * factor));
      updateTransform();
    }, { passive: false });

    // 切边算法：精准基于节点 Card 外框计算起点和终点，防止连线穿透或被卡片背景覆盖
    const NODE_SIZES = {
      topic: { hw: 150, hh: 55 },
      hub: { hw: 95, hh: 28 },
      concept: { hw: 95, hh: 24 }
    };

    function trimLine(p1, p2, type1 = 'concept', type2 = 'concept') {
      const s1 = NODE_SIZES[type1] || NODE_SIZES.concept;
      const s2 = NODE_SIZES[type2] || NODE_SIZES.concept;
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist, uy = dy / dist;

      const off1 = Math.min(s1.hw / (Math.abs(ux) || 1e-6), s1.hh / (Math.abs(uy) || 1e-6)) + 10;
      const off2 = Math.min(s2.hw / (Math.abs(ux) || 1e-6), s2.hh / (Math.abs(uy) || 1e-6)) + 10;

      return [
        { x: p1.x + ux * off1, y: p1.y + uy * off1 },
        { x: p2.x - ux * off2, y: p2.y - uy * off2 }
      ];
    }

    function calcBezierCurve(p1, p2, curveOffset = 0) {
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const dx = p2.x - p1.x, dy = p2.y - p1.y, dist = Math.hypot(dx, dy) || 1;
      const cx = mx + (-dy / dist) * curveOffset;
      const cy = my + (dx / dist) * curveOffset;
      return \`M\${p1.x} \${p1.y} Q \${cx} \${cy} \${p2.x} \${p2.y}\`;
    }

    function calcMidpoint(p1, p2, curveOffset = 0) {
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const dx = p2.x - p1.x, dy = p2.y - p1.y, dist = Math.hypot(dx, dy) || 1;
      const cx = mx + (-dy / dist) * curveOffset;
      const cy = my + (dx / dist) * curveOffset;
      return { x: 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x, y: 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y };
    }

    function renderBoard() {
      const nodesContainer = document.getElementById('nodes-container');
      const edgesContainer = document.getElementById('edges-container');
      nodesContainer.innerHTML = '';
      edgesContainer.innerHTML = '';

      const posMap = { '__topic__': { x: 1400, y: 980 } };
      const domains = BOARD.domains || [];

      // 1. 计算 Domain 能力域节点位置
      domains.forEach((dom, idx) => {
        const domKey = '__dom__' + dom;
        if (BOARD.pinnedPositions && BOARD.pinnedPositions[domKey]) {
          posMap[domKey] = BOARD.pinnedPositions[domKey];
        } else {
          const angle = (-90 + (idx * 360) / (domains.length || 1)) * (Math.PI / 180);
          posMap[domKey] = { x: 1400 + 430 * Math.cos(angle), y: 980 + 268 * Math.sin(angle) };
        }
      });

      // 2. 计算 Concept 概念节点位置
      domains.forEach((dom) => {
        const domKey = '__dom__' + dom;
        const hPos = posMap[domKey];
        const concepts = (BOARD.nodes || []).filter(n => n.domain === dom);
        const dir = hPos.x >= 1400 ? 1 : -1;
        const startX = hPos.x + dir * 262;
        const startY = hPos.y - ((concepts.length - 1) / 2) * 82;

        concepts.forEach((c, idx) => {
          if (BOARD.pinnedPositions && BOARD.pinnedPositions[c.id]) {
            posMap[c.id] = BOARD.pinnedPositions[c.id];
          } else if (c.parentId && posMap[c.parentId]) {
            const p = posMap[c.parentId];
            const pDir = p.x >= 1400 ? 1 : -1;
            posMap[c.id] = { x: p.x + pDir * 230, y: p.y + 42 };
          } else {
            posMap[c.id] = { x: startX, y: startY + idx * 82 };
          }
        });
      });

      // 3. 渲染 Topic 主题中心节点
      const topicEl = document.createElement('div');
      topicEl.className = 'node-topic';
      topicEl.style.left = posMap['__topic__'].x + 'px';
      topicEl.style.top = posMap['__topic__'].y + 'px';
      topicEl.innerHTML = \`<div style="font-size: 12px; color: var(--muted); letter-spacing: 0.5px;">核心主题</div>
        <div style="font-size: 24px; font-weight: 700; color: var(--ink); margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${BOARD.topic || BOARD.name}</div>
        <div style="font-size: 13px; font-family: var(--font-mono); color: var(--muted); margin-top: 6px;">\${(BOARD.nodes || []).length} 概念 · \${domains.length} 能力域</div>\`;
      nodesContainer.appendChild(topicEl);

      // 4. 渲染 Hub 能力域节点
      domains.forEach((dom) => {
        const domKey = '__dom__' + dom;
        const p = posMap[domKey];
        if (!p) return;
        const color = getDomainColor(dom);
        const count = (BOARD.nodes || []).filter(n => n.domain === dom).length;

        const hubEl = document.createElement('div');
        hubEl.className = 'node-hub';
        hubEl.style.left = p.x + 'px'; hubEl.style.top = p.y + 'px';
        hubEl.style.border = \`2px solid color-mix(in srgb, \${color} 80%, transparent)\`;
        hubEl.innerHTML = \`<div style="width: 32px; height: 32px; border-radius: 8px; background: color-mix(in srgb, \${color} 22%, transparent); color: \${color}; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 16px;">⚡</div>
          <div>
            <div style="font-size: 10px; font-weight: 700; color: \${color}; text-transform: uppercase;">能力域 HUB</div>
            <div style="font-size: 16px; font-weight: 700; color: var(--ink);">\${dom}</div>
          </div>
          <div style="background: color-mix(in srgb, \${color} 22%, transparent); color: \${color}; border-radius: 99px; padding: 2px 8px; font-size: 12.5px; font-weight: 700; border: 1px solid color-mix(in srgb, \${color} 30%, transparent);">\${count}</div>\`;
        nodesContainer.appendChild(hubEl);
      });

      // 5. 渲染 Concept 概念卡片节点
      (BOARD.nodes || []).forEach((node) => {
        const p = posMap[node.id];
        if (!p) return;
        const color = getDomainColor(node.domain);
        const isSel = selectedId === node.id;
        const cEl = document.createElement('div');
        cEl.className = 'node-concept' + (isSel ? ' selected' : '');
        cEl.style.left = p.x + 'px'; cEl.style.top = p.y + 'px';
        cEl.onclick = () => selectNode(node);
        cEl.innerHTML = \`<div style="width: 20px; height: 20px; border-radius: 6px; background: \${isSel ? 'var(--accent)' : 'color-mix(in srgb, ' + color + ' 22%, transparent)'}; display: flex; align-items: center; justify-content: center; shrink: 0;">
            <div style="width: 8px; height: 8px; border-radius: 99px; background: \${isSel ? 'var(--seg-ink)' : color}"></div>
          </div>
          <div style="overflow: hidden; flex: 1;">
            <div style="font-size: 13px; font-weight: 700; color: var(--ink); font-family: var(--font-mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${node.title || node.id}</div>
            <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\${node.one_liner}</div>
          </div>\`;
        nodesContainer.appendChild(cEl);
      });

      // 6. 渲染 Topic ➔ Domain 动态虚线流光导引线
      domains.forEach(dom => {
        const domKey = '__dom__' + dom;
        const rawP1 = posMap['__topic__'];
        const rawP2 = posMap[domKey];
        if (!rawP1 || !rawP2) return;

        const [p1, p2] = trimLine(rawP1, rawP2, 'topic', 'hub');
        const d = calcBezierCurve(p1, p2, 22);

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // 主线
        const pathBase = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathBase.setAttribute('d', d); pathBase.setAttribute('stroke', 'var(--accent)');
        pathBase.setAttribute('stroke-width', '1.6'); pathBase.setAttribute('stroke-opacity', '0.45');
        pathBase.setAttribute('fill', 'none'); pathBase.setAttribute('stroke-dasharray', '5 5');
        pathBase.setAttribute('vector-effect', 'non-scaling-stroke');
        g.appendChild(pathBase);

        // 流光层
        const pathFlow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathFlow.setAttribute('d', d); pathFlow.setAttribute('class', 'anim-flow');
        pathFlow.setAttribute('stroke', 'var(--accent)'); pathFlow.setAttribute('stroke-width', '2.2');
        pathFlow.setAttribute('fill', 'none'); pathFlow.setAttribute('stroke-dasharray', '6 15');
        pathFlow.setAttribute('stroke-opacity', '0.9');
        pathFlow.setAttribute('vector-effect', 'non-scaling-stroke');
        g.appendChild(pathFlow);

        edgesContainer.appendChild(g);
      });

      // 7. 渲染 Domain ➔ Concept 树状引导连线 (含流光)
      domains.forEach((dom) => {
        const hKey = '__dom__' + dom;
        const hPos = posMap[hKey];
        const domColor = getDomainColor(dom);

        (BOARD.nodes || []).filter(n => n.domain === dom).forEach(c => {
          const cPos = posMap[c.id];
          if (!cPos) return;
          const fromPos = c.parentId && posMap[c.parentId] ? posMap[c.parentId] : hPos;
          const fromType = c.parentId ? 'concept' : 'hub';

          const [p1, p2] = trimLine(fromPos, cPos, fromType, 'concept');
          const d = calcBezierCurve(p1, p2, 10);
          const isSel = selectedId === c.id;

          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

          const pathBase = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          pathBase.setAttribute('d', d); pathBase.setAttribute('stroke', 'var(--accent)');
          pathBase.setAttribute('stroke-width', isSel ? '2.4' : '1.5');
          pathBase.setAttribute('stroke-opacity', isSel ? '1' : '0.65');
          pathBase.setAttribute('fill', 'none');
          pathBase.setAttribute('vector-effect', 'non-scaling-stroke');
          g.appendChild(pathBase);

          const pathFlow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          pathFlow.setAttribute('d', d); pathFlow.setAttribute('class', 'anim-flow');
          pathFlow.setAttribute('stroke', domColor); pathFlow.setAttribute('stroke-width', '2.0');
          pathFlow.setAttribute('fill', 'none'); pathFlow.setAttribute('stroke-dasharray', '6 15');
          pathFlow.setAttribute('vector-effect', 'non-scaling-stroke');
          g.appendChild(pathFlow);

          edgesContainer.appendChild(g);
        });
      });

      // 8. 渲染 100% 高保真交替曲率自定义语义关联弧线 (Bezier + Marker + Label Pill + Flow Dash)
      const pairCounts = {};
      (BOARD.edges || []).forEach((edge) => {
        const rawP1 = posMap[edge.fromNodeId];
        const rawP2 = posMap[edge.toNodeId];
        if (!rawP1 || !rawP2) return;

        const isSelected = selectedId === edge.fromNodeId || selectedId === edge.toNodeId;
        const opacity = selectedId ? (isSelected ? 1 : 0.18) : 0.85;

        const pairKey = edge.fromNodeId < edge.toNodeId
          ? \`\${edge.fromNodeId}::\${edge.toNodeId}\`
          : \`\${edge.toNodeId}::\${edge.fromNodeId}\`;
        const pairIdx = pairCounts[pairKey] || 0;
        pairCounts[pairKey] = pairIdx + 1;

        const isReverse = edge.fromNodeId > edge.toNodeId;
        const dirMult = pairIdx % 2 === 0 ? 1 : -1;
        const baseCurve = 22 + Math.floor(pairIdx / 2) * 26;
        const curveOffset = (isReverse ? -1 : 1) * dirMult * baseCurve;

        const [p1, p2] = trimLine(rawP1, rawP2, 'concept', 'concept');
        const d = calcBezierCurve(p1, p2, curveOffset);
        const midPos = calcMidpoint(p1, p2, curveOffset);

        let strokeColor = 'var(--edge-strong)';
        let markerId = 'marker-grey';
        let labelText = edge.label;
        let isDashed = false;
        let hasArrow = true;

        switch (edge.relationType) {
          case 'prerequisite':
          case 'depends_on':
            strokeColor = 'var(--accent)'; markerId = 'marker-accent'; labelText = labelText || '依赖'; break;
          case 'calls':
            strokeColor = 'var(--dom-sky)'; markerId = 'marker-sky'; labelText = labelText || '调用'; isDashed = true; break;
          case 'implements':
            strokeColor = 'var(--dom-violet)'; markerId = 'marker-violet'; labelText = labelText || '实现'; isDashed = true; break;
          case 'application':
            strokeColor = 'var(--dom-emerald)'; markerId = 'marker-emerald'; labelText = labelText || '应用'; break;
          case 'related':
          default:
            strokeColor = 'var(--edge-strong)'; markerId = 'marker-grey'; labelText = labelText || '相关'; isDashed = true; hasArrow = false; break;
        }

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // 主关联底线
        const pathBase = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathBase.setAttribute('d', d); pathBase.setAttribute('stroke', strokeColor);
        pathBase.setAttribute('stroke-width', isSelected ? '2.4' : '1.6');
        pathBase.setAttribute('stroke-opacity', opacity.toString());
        pathBase.setAttribute('fill', 'none');
        pathBase.setAttribute('vector-effect', 'non-scaling-stroke');
        if (isDashed) pathBase.setAttribute('stroke-dasharray', '5 4');
        if (hasArrow) pathBase.setAttribute('marker-end', \`url(#\${markerId})\`);
        g.appendChild(pathBase);

        // 流体 Dash 动画发光层
        const pathFlow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathFlow.setAttribute('d', d); pathFlow.setAttribute('class', 'anim-flow');
        pathFlow.setAttribute('stroke', strokeColor); pathFlow.setAttribute('stroke-width', '2.2');
        pathFlow.setAttribute('stroke-opacity', (opacity * 0.95).toString());
        pathFlow.setAttribute('fill', 'none'); pathFlow.setAttribute('stroke-dasharray', '6 15');
        pathFlow.setAttribute('vector-effect', 'non-scaling-stroke');
        g.appendChild(pathFlow);

        // 中点 Label 胶囊 Pill
        if (labelText) {
          const labelG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          labelG.setAttribute('transform', \`translate(\${midPos.x}, \${midPos.y})\`);
          labelG.setAttribute('style', \`opacity: \${opacity}\`);

          const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x', '-24'); rect.setAttribute('y', '-10');
          rect.setAttribute('width', '48'); rect.setAttribute('height', '20');
          rect.setAttribute('rx', '10'); rect.setAttribute('ry', '10');
          rect.setAttribute('fill', 'var(--card-bg)'); rect.setAttribute('stroke', strokeColor);
          rect.setAttribute('stroke-width', '1.4');
          labelG.appendChild(rect);

          const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          text.setAttribute('x', '0'); text.setAttribute('y', '3.5');
          text.setAttribute('text-anchor', 'middle'); text.setAttribute('fill', 'var(--ink)');
          text.setAttribute('font-size', '11'); text.setAttribute('font-weight', '600');
          text.setAttribute('font-family', 'var(--font-mono)');
          text.textContent = labelText;
          labelG.appendChild(text);

          g.appendChild(labelG);
        }

        edgesContainer.appendChild(g);
      });
    }

    function selectNode(node) {
      selectedId = node.id;
      document.getElementById('sb-title').innerText = node.title || node.id;
      document.getElementById('sb-domain').innerText = '能力域：' + node.domain;
      document.getElementById('sb-desc').innerText = node.one_liner || '暂无描述';
      document.getElementById('sidebar').classList.add('open');
      renderBoard();
    }

    function closeSidebar() {
      selectedId = null;
      document.getElementById('sidebar').classList.remove('open');
      renderBoard();
    }

    updateTransform();
    renderBoard();
  </script>
</body>
</html>`;
}
