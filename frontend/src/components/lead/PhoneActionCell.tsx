import React, { useState } from 'react';
import { Smartphone, Copy, Check } from 'lucide-react';
import { EditableExcelCell } from './EditableExcelCell';

// Icon Điện thoại bàn đơn sắc, đơn giản để phân biệt với Di động
export const LandlinePhoneIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 8c0-2.5 3.6-4 8-4s8 1.5 8 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5V8.5c-1-.3-2-.4-3-.4s-2 .1-3 .4v1A1.5 1.5 0 0 1 7.5 11h-2A1.5 1.5 0 0 1 4 9.5V8Z" />
    <path d="M6 12h12l1.5 7.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5L6 12Z" />
    <circle cx="12" cy="16.5" r="1.4" />
  </svg>
);

interface PhoneActionCellProps {
  phone?: string;
  variant: 'hotline' | 'owner';
  onSave: (newValue: string) => Promise<void> | void;
  onCopied?: (phone: string) => void;
}

export const PhoneActionCell: React.FC<PhoneActionCellProps> = ({
  phone = '',
  variant,
  onSave,
  onCopied,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopied(true);
    onCopied?.(phone);
    setTimeout(() => setCopied(false), 1500);
  };

  const isHotline = variant === 'hotline';

  return (
    <div className="flex items-center justify-between gap-1.5 w-full">
      {/* Icon đơn sắc phân biệt: Điện thoại bàn (Hotline quán) vs Di động (Owner Phone) */}
      <span
        title={isHotline ? 'SĐT bàn nhà hàng (Hotline)' : 'SĐT di động chủ quán'}
        className="text-slate-400 shrink-0 flex items-center"
      >
        {isHotline ? (
          <LandlinePhoneIcon className="w-3.5 h-3.5" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        )}
      </span>

      {/* Ô số điện thoại (Double-click sửa inline + tự format & check trùng) */}
      <EditableExcelCell
        value={phone}
        type="phone"
        className="flex-1 min-w-0 text-sky-700 font-medium"
        onSave={onSave}
      />

      {/* Nút Copy 1-click */}
      {phone && (
        <button
          type="button"
          onClick={handleCopy}
          title="Copy số điện thoại"
          className="p-0.5 text-slate-400 hover:text-sky-600 shrink-0 cursor-pointer"
        >
          {copied ? (
            <Check className="w-3 h-3 text-emerald-600" />
          ) : (
            <Copy className="w-3 h-3" />
          )}
        </button>
      )}
    </div>
  );
};
