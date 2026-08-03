import React, { useState } from 'react';
import { useGraphStore } from '../../store/useGraphStore';
import type { RelationType } from '../../types/graph';
import { Icon } from '../Icons';

interface ConnectRelationModalProps {
  fromNodeId: string | null;
  toNodeId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ConnectRelationModal: React.FC<ConnectRelationModalProps> = ({
  fromNodeId,
  toNodeId,
  isOpen,
  onClose
}) => {
  const { addEdge, setIsConnectMode } = useGraphStore();
  const [relationType, setRelationType] = useState<RelationType>('prerequisite');

  if (!isOpen || !fromNodeId || !toNodeId) return null;

  const handleConfirm = () => {
    addEdge(fromNodeId, toNodeId, relationType);
    setIsConnectMode(false);
    onClose();
  };

  const options: { type: RelationType; label: string; desc: string; color: string }[] = [
    {
      type: 'depends_on',
      label: '前置依赖 (Dependency / Depends On)',
      desc: '目标节点依赖起始节点，运行/理解目标节点需先掌握起始节点',
      color: 'var(--accent)'
    },
    {
      type: 'calls',
      label: '数据调用 (Dataflow / Calls API)',
      desc: '起始节点在运行/流程中传输数据或调用目标节点的 API',
      color: 'var(--dom-sky)'
    },
    {
      type: 'implements',
      label: '架构实现 (Implements / Extends)',
      desc: '目标节点是起始节点的具体实现、拓展落地或构架方案',
      color: 'var(--dom-violet)'
    },
    {
      type: 'application',
      label: '应用落地 (Applied In)',
      desc: '起始节点在目标实战场景、工程生产环境中的应用落地',
      color: 'var(--dom-emerald)'
    },
    {
      type: 'related',
      label: '扩展关联 (Related)',
      desc: '概念之间具有业务互补、联想或架构上的逻辑关联',
      color: 'var(--edge-strong)'
    }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="w-[440px] p-6 rounded-xl lift-1"
        style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--line)',
          color: 'var(--ink)'
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 style={{ fontSize: 17, fontWeight: 600 }}>建立节点链接关系</h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}
          >
            <Icon name="chev" size={16} />
          </button>
        </div>

        <div className="mb-4 p-3 rounded-lg flex items-center justify-between" style={{ background: 'var(--bg)', border: '1px solid var(--line)', fontSize: 13 }}>
          <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{fromNodeId}</span>
          <span style={{ color: 'var(--muted)' }}>➔ 建立链接 ➔</span>
          <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{toNodeId}</span>
        </div>

        <div className="flex flex-col gap-3 mb-5">
          {options.map((opt) => {
            const isSelected = relationType === opt.type;
            return (
              <div
                key={opt.type}
                onClick={() => setRelationType(opt.type)}
                className="p-3 rounded-lg cursor-pointer transition-all hover-lift"
                style={{
                  background: isSelected ? 'var(--bg)' : 'transparent',
                  border: isSelected ? `1.5px solid ${opt.color}` : '1px solid var(--line)'
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 600, color: opt.color }}>{opt.label}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{opt.desc}</div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '7px 16px',
              borderRadius: 6,
              fontSize: 14,
              background: 'transparent',
              border: '1px solid var(--line)',
              color: 'var(--ink-soft)',
              cursor: 'pointer'
            }}
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            style={{
              padding: '7px 18px',
              borderRadius: 6,
              fontSize: 14,
              background: 'var(--accent)',
              border: 'none',
              color: 'var(--seg-ink)',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            确认链接
          </button>
        </div>
      </div>
    </div>
  );
};
