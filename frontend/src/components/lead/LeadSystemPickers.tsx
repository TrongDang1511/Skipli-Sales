/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/LeadSystemPickers.tsx
 * VAI TRÒ: Bộ chọn chuyên dụng cho trường POS (chọn 1 + tự nhập) và OO / Delivery (chọn nhiều + tự nhập)
 * ==============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { US_POS_SYSTEMS, US_OO_DELIVERY_PLATFORMS } from '../../types/lead.types';

interface PosSystemPickerProps {
  value: string;
  onChange: (nextVal: string) => void;
  placeholder?: string;
  compact?: boolean;
}

/**
 * Dropdown chọn POS từ danh sách ~10 POS lớn tại Mỹ + cho phép tự gõ thêm POS mới.
 */
export const PosSystemPicker: React.FC<PosSystemPickerProps> = ({
  value,
  onChange,
  placeholder = 'Chọn hoặc nhập POS...',
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const options = ['Checking...', ...US_POS_SYSTEMS];
  const filteredOptions = normalizedQuery
    ? options.filter((opt) => opt.toLowerCase().includes(normalizedQuery))
    : options;

  const exactMatch = options.some((opt) => opt.toLowerCase() === normalizedQuery);
  const showCustomAdd = normalizedQuery.length > 0 && !exactMatch;

  const selectValue = (nextVal: string) => {
    onChange(nextVal);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-1.5 bg-white border border-slate-200 rounded-lg text-left transition-colors hover:border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        <span
          className={`truncate ${
            !value || value === 'Checking...' ? 'text-slate-400 font-normal' : 'text-slate-800 font-semibold'
          }`}
        >
          {value || placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden min-w-[180px]">
          <div className="p-1.5 border-b border-slate-100">
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  e.preventDefault();
                  selectValue(query.trim());
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              placeholder="Tìm hoặc gõ POS mới..."
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="max-h-48 overflow-y-auto py-1">
            {showCustomAdd && (
              <button
                type="button"
                onClick={() => selectValue(query.trim())}
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-blue-600 hover:bg-blue-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm &quot;{query.trim()}&quot;</span>
              </button>
            )}

            {filteredOptions.map((opt) => {
              const isSelected = value === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectValue(opt)}
                  className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                </button>
              );
            })}

            {filteredOptions.length === 0 && !showCustomAdd && (
              <div className="px-3 py-2 text-[11px] text-slate-400">Không tìm thấy kết quả</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface OoDeliveryMultiPickerProps {
  value: string[];
  onChange: (nextValues: string[]) => void;
  placeholder?: string;
  compact?: boolean;
}

/**
 * Multi-select OO / Delivery (DoorDash, Uber Eats, Grubhub...) + cho phép tự nhập nền tảng mới.
 */
export const OoDeliveryMultiPicker: React.FC<OoDeliveryMultiPickerProps> = ({
  value,
  onChange,
  placeholder = 'Chọn OO / Delivery...',
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedList = Array.isArray(value) ? value : [];
  const normalizedQuery = query.trim().toLowerCase();

  // Gộp danh sách gợi ý + các giá trị custom đã chọn từ trước
  const allKnownOptions = Array.from(new Set([...US_OO_DELIVERY_PLATFORMS, ...selectedList]));
  const filteredOptions = normalizedQuery
    ? allKnownOptions.filter((opt) => opt.toLowerCase().includes(normalizedQuery))
    : allKnownOptions;

  const exactMatch = allKnownOptions.some((opt) => opt.toLowerCase() === normalizedQuery);
  const showCustomAdd = normalizedQuery.length > 0 && !exactMatch;

  const toggleItem = (item: string) => {
    const exists = selectedList.some((x) => x.toLowerCase() === item.toLowerCase());
    if (exists) {
      onChange(selectedList.filter((x) => x.toLowerCase() !== item.toLowerCase()));
    } else {
      onChange([...selectedList, item]);
    }
  };

  const addCustomItem = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (!selectedList.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...selectedList, trimmed]);
    }
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className={`w-full flex items-center justify-between gap-1.5 bg-white border border-slate-200 rounded-lg transition-colors hover:border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer ${
          compact ? 'px-2 py-1 min-h-[28px]' : 'px-2.5 py-1.5 min-h-[32px]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
          {selectedList.length === 0 ? (
            <span className={`text-slate-400 ${compact ? 'text-[11px]' : 'text-xs'}`}>
              {placeholder}
            </span>
          ) : (
            selectedList.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-semibold"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleItem(item);
                  }}
                  className="text-sky-500 hover:text-rose-600 cursor-pointer"
                  title={`Bỏ ${item}`}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))
          )}
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden min-w-[200px]">
          <div className="p-1.5 border-b border-slate-100">
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  e.preventDefault();
                  addCustomItem(query);
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              placeholder="Tìm hoặc gõ thêm OO / Delivery..."
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="max-h-48 overflow-y-auto py-1">
            {showCustomAdd && (
              <button
                type="button"
                onClick={() => addCustomItem(query)}
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-blue-600 hover:bg-blue-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm &quot;{query.trim()}&quot;</span>
              </button>
            )}

            {filteredOptions.map((opt) => {
              const isSelected = selectedList.some((x) => x.toLowerCase() === opt.toLowerCase());
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleItem(opt)}
                  className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-sky-50 text-sky-800 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-sky-600" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
