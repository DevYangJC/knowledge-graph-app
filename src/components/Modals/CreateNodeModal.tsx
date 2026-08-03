import React, { useState } from 'react';
import { useGraphStore } from '../../store/useGraphStore';
import { IconPicker } from './IconPicker';
import { Icon } from '../Icons';

interface CreateNodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateNodeModal: React.FC<CreateNodeModalProps> = ({
  isOpen,
  onClose
}) => {
  const { currentBoard, addNode } = useGraphStore();

  const [id, setId] = useState('');
  const [domain, setDomain] = useState('');
  const [oneLiner, setOneLiner] = useState('');
  const [stage, setStage] = useState('stage-1');
  const [iconName, setIconName] = useState('cpu');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !currentBoard) return null;

  const domains = currentBoard.domains || ['通用'];
  const defaultDomain = domain || domains[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !oneLiner.trim()) return;

    const formattedId = id.trim().toLowerCase().replace(/\s+/g, '-');

    const exists = (currentBoard.nodes || []).some((n) => n.id === formattedId);
    if (exists) {
      setErrorMsg(`节点 ID "${formattedId}" 已存在，请使用唯一标识`);
      return;
    }

    setErrorMsg('');
    addNode({
      id: formattedId,
      domain: defaultDomain,
      one_liner: oneLiner.trim(),
      stage: stage.trim() || 'stage-1',
      iconName,
      sources: [`experiments/${formattedId}/handbook.md`],
      links: []
    });

    setId('');
    setOneLiner('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="w-[420px] p-6 rounded-xl lift-1 overflow-y-auto max-h-[90vh]"
        style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--line)',
          color: 'var(--ink)'
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>添加新概念节点</h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}
          >
            <Icon name="chev" size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label style={{ fontSize: 13, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
              节点 ID / Slug (唯一标识)
            </label>
            <input
              type="text"
              required
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="如：langchain-rag-agent"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                background: 'var(--bg)',
                border: errorMsg ? '1px solid #f87171' : '1px solid var(--line)',
                color: 'var(--ink)',
                fontSize: 14,
                fontFamily: 'var(--font-mono)',
                outline: 'none'
              }}
            />
            {errorMsg && (
              <span style={{ fontSize: 12, color: '#f87171', marginTop: 4, display: 'block' }}>
                {errorMsg}
              </span>
            )}
          </div>

          <div>
            <label style={{ fontSize: 13, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
              所属能力域
            </label>
            <select
              value={defaultDomain}
              onChange={(e) => setDomain(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontSize: 14,
                outline: 'none'
              }}
            >
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
              选择节点图标
            </label>
            <IconPicker selectedIcon={iconName} onSelect={setIconName} />
          </div>

          <div>
            <label style={{ fontSize: 13, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
              阶段标识 (Stage)
            </label>
            <input
              type="text"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              placeholder="如：stage-1 stage-2"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontSize: 14,
                outline: 'none'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
              核心描述 / 长文本简介
            </label>
            <textarea
              required
              rows={3}
              value={oneLiner}
              onChange={(e) => setOneLiner(e.target.value)}
              placeholder="描述该概念的功能、技术原理解释或实战结论..."
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontSize: 13.5,
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          <div className="flex justify-end gap-3 mt-2">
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
              type="submit"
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
              创建节点
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
