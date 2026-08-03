import React from 'react';
import { Icon } from '../Icons';

interface IconPickerProps {
  selectedIcon?: string;
  onSelect: (iconName: string) => void;
}

const AVAILABLE_ICONS = [
  'compass',
  'search',
  'folder',
  'layers',
  'alert',
  'grid',
  'tree',
  'cpu',
  'queue',
  'server',
  'star',
  'shuffle'
];

export const IconPicker: React.FC<IconPickerProps> = ({
  selectedIcon = 'cpu',
  onSelect
}) => {
  return (
    <div className="flex flex-wrap gap-2 p-2 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--line)' }}>
      {AVAILABLE_ICONS.map((iconName) => {
        const isSelected = selectedIcon === iconName;
        return (
          <button
            key={iconName}
            type="button"
            onClick={() => onSelect(iconName)}
            className="flex items-center justify-center p-2 rounded-md transition-colors"
            style={{
              width: 34,
              height: 34,
              border: isSelected ? '1.5px solid var(--accent)' : '1px solid transparent',
              background: isSelected ? 'var(--card-bg)' : 'transparent',
              color: isSelected ? 'var(--accent)' : 'var(--muted)',
              cursor: 'pointer'
            }}
            title={iconName}
          >
            <Icon name={iconName} size={16} />
          </button>
        );
      })}
    </div>
  );
};
