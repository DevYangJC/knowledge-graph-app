import React, { useState } from 'react';
import { useGraphStore } from '../../store/useGraphStore';
import { Icon } from '../Icons';

interface CreateBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateBoardModal: React.FC<CreateBoardModalProps> = ({
  isOpen,
  onClose
}) => {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [domainInput, setDomainInput] = useState('基础能力, 核心引擎, 高级应用');

  const { createBoard } = useGraphStore();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !topic.trim()) return;

    const domains = domainInput
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    await createBoard(name.trim(), topic.trim(), domains.length ? domains : ['通用']);
    setName('');
    setTopic('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="w-96 p-6 rounded-xl lift-1"
        style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--line)',
          color: 'var(--ink)'
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>新建知识画板</h3>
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
              画板名称
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：LangChain 架构演进"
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
              核心主题 (Topic)
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="如：LangChain"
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
              能力域划分 (逗号分隔)
            </label>
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="基础能力, 核心引擎, 高级应用"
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
              创建
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
