import React, { useState, useRef, useCallback } from 'react';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { DetailSidebar } from './components/DetailSidebar';
import { Canvas } from './components/GraphCanvas/Canvas';
import { Legend } from './components/Legend';
import { ZoomControls } from './components/ZoomControls';
import { ConfirmModal } from './components/Modals/ConfirmModal';

export const App: React.FC = () => {
  const [zoomPct, setZoomPct] = useState(100);

  const fitFnRef = useRef<(() => void) | null>(null);
  const zoomFnRef = useRef<((factor: number) => void) | null>(null);

  const handleRegisterFit = useCallback((fn: () => void) => {
    fitFnRef.current = fn;
  }, []);

  const handleRegisterZoom = useCallback((fn: (factor: number) => void) => {
    zoomFnRef.current = fn;
  }, []);

  const handleZoom = (factor: number) => {
    if (zoomFnRef.current) {
      zoomFnRef.current(factor);
    }
  };

  const handleFit = () => {
    if (fitFnRef.current) {
      fitFnRef.current();
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden">
      {/* 1. 顶栏 (Agent Kit + 知识图谱标题 + 自动保存状态指示 + 三套主题) */}
      <Header />

      {/* 2. 快捷搜索 & 功能 Toolbar */}
      <Toolbar />

      {/* 3. 中央内容区域 (Canvas + Detail Sidebar + 图例/控制条) */}
      <div className="relative flex-1 flex overflow-hidden">
        {/* SVG/DOM 交互式画布 */}
        <Canvas
          onZoomChange={setZoomPct}
          onRegisterFit={handleRegisterFit}
          onRegisterZoom={handleRegisterZoom}
        />

        {/* 左下角关系图例 */}
        <Legend />

        {/* 右下角 (+ / - / 适配视图) 缩放面板 */}
        <ZoomControls
          pct={zoomPct}
          onZoom={handleZoom}
          onFit={handleFit}
        />

        {/* 右侧概念详情面板 */}
        <DetailSidebar />
      </div>

      {/* 风格统一的确认/输入弹窗 */}
      <ConfirmModal />
    </div>
  );
};

export default App;
