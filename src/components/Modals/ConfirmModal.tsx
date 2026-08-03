import React, { useState, useEffect } from 'react';
import { useGraphStore } from '../../store/useGraphStore';
import { Icon } from '../Icons';

export const ConfirmModal: React.FC = () => {
  const { confirmModal, closeConfirm } = useGraphStore();
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (confirmModal) {
      setInputValue(confirmModal.defaultValue || '');
    }
  }, [confirmModal]);

  if (!confirmModal) return null;

  const {
    title,
    message,
    confirmText = '确认',
    cancelText = '取消',
    danger = false,
    type = 'confirm',
    inputPlaceholder = '请输入...',
    onConfirm
  } = confirmModal;

  const handleConfirm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (type === 'prompt' && !inputValue.trim()) return;
    closeConfirm();
    if (onConfirm) {
      onConfirm(type === 'prompt' ? inputValue.trim() : undefined);
    }
  };

  const handleCancel = () => {
    closeConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 anim-fade-in"
      style={{
        background: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)'
      }}
      onClick={handleCancel}
    >
      <div
        className="w-full max-w-md p-6 rounded-2xl shadow-2xl border anim-scale-up"
        style={{
          background: 'var(--card-bg)',
          borderColor: danger ? 'rgba(239, 68, 68, 0.4)' : 'var(--line)',
          boxShadow: danger
            ? '0 20px 40px rgba(239, 68, 68, 0.15)'
            : '0 20px 40px rgba(0, 0, 0, 0.35)',
          color: 'var(--ink)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div
            className="flex items-center justify-center flex-shrink-0 w-11 h-11 rounded-xl"
            style={{
              background: danger
                ? 'rgba(239, 68, 68, 0.12)'
                : 'color-mix(in srgb, var(--accent) 15%, transparent)',
              color: danger ? '#ef4444' : 'var(--accent)'
            }}
          >
            <Icon name={danger ? 'alert' : type === 'prompt' ? 'edit' : 'layers'} size={22} />
          </div>

          <div className="flex-1">
            <h3 className="text-lg font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              {message}
            </p>

            {type === 'prompt' && (
              <form onSubmit={handleConfirm} className="mt-4">
                <input
                  type="text"
                  autoFocus
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={inputPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none"
                  style={{
                    background: 'var(--bg)',
                    borderColor: 'var(--accent)',
                    color: 'var(--ink)'
                  }}
                />
              </form>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          {type !== 'alert' && (
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 text-sm font-medium rounded-xl border transition-all hover-lift"
              style={{
                borderColor: 'var(--line)',
                color: 'var(--ink)',
                background: 'transparent'
              }}
            >
              {cancelText}
            </button>
          )}

          <button
            type="button"
            onClick={() => handleConfirm()}
            className="px-5 py-2 text-sm font-semibold rounded-xl transition-all hover-lift"
            style={{
              background: danger ? '#ef4444' : 'var(--accent)',
              color: '#ffffff',
              boxShadow: danger
                ? '0 4px 14px rgba(239, 68, 68, 0.35)'
                : '0 4px 14px color-mix(in srgb, var(--accent) 40%, transparent)'
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
