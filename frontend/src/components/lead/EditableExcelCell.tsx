import React, { useState, useEffect, useRef } from 'react';
import { formatUsPhoneNumber } from './QuickAddLeadModal';

interface EditableExcelCellProps {
  value: string | number;
  type?: 'text' | 'number' | 'url' | 'email' | 'phone';
  placeholder?: string;
  className?: string;
  displayRender?: (val: string | number) => React.ReactNode;
  onSave: (newValue: string) => Promise<void> | void;
}

/**
 * Ô dữ liệu kiểu Excel hỗ trợ Double-Click để sửa trực tiếp tại chỗ.
 * Hỗ trợ tự động định dạng SĐT Mỹ (XXX) XXX-XXXX khi type="phone".
 * Enter / Blur để lưu ngay, Escape để hủy bỏ.
 */
export const EditableExcelCell: React.FC<EditableExcelCellProps> = ({
  value,
  type = 'text',
  placeholder = '—',
  className = '',
  displayRender,
  onSave,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value ?? ''));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(value ?? ''));
    }
  }, [value, isEditing]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commit = async () => {
    setIsEditing(false);
    const normalizedOld = String(value ?? '');
    if (draft === normalizedOld) return;
    await onSave(draft);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(type === 'phone' ? formatUsPhoneNumber(raw) : raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDraft(String(value ?? ''));
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type={type === 'number' ? 'number' : 'text'}
        min={type === 'number' ? 0 : undefined}
        value={draft}
        onChange={handleChange}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        placeholder={type === 'phone' ? '(XXX) XXX-XXXX' : undefined}
        className="w-full min-w-[115px] px-2 py-1 text-xs bg-white border border-sky-500 rounded shadow-xs focus:outline-none focus:ring-2 focus:ring-sky-500/25 text-slate-900"
      />
    );
  }

  return (
    <div
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
      title="Nhấp đúp (double-click) để sửa nhanh"
      className={`group/cell min-h-[24px] flex items-center cursor-text rounded px-1 -mx-1 hover:bg-sky-50/70 transition-colors ${className}`}
    >
      {displayRender ? (
        displayRender(value)
      ) : (
        <span className="truncate block w-full text-xs">
          {value !== undefined && value !== null && String(value).trim() !== ''
            ? String(value)
            : <span className="text-slate-300">{placeholder}</span>}
        </span>
      )}
    </div>
  );
};
