/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/CreatedDateRangePicker.tsx
 * VAI TRÒ: Bộ chọn khoảng ngày / ngày cụ thể trực quan kèm Preset Filters (giống mẫu Calendar)
 * ==============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface CreatedDateRangePickerProps {
  createdFrom?: string;
  createdTo?: string;
  onChange: (range: { createdFrom?: string; createdTo?: string }) => void;
}

type PresetKey =
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_WEEK'
  | 'LAST_7_DAYS'
  | 'PREVIOUS_WEEK'
  | 'THIS_MONTH'
  | 'PREVIOUS_MONTH'
  | 'LAST_3_MONTHS'
  | 'LAST_6_MONTHS';

const PRESET_LIST: Array<{ key: PresetKey; label: string }> = [
  { key: 'TODAY', label: 'Today' },
  { key: 'YESTERDAY', label: 'Yesterday' },
  { key: 'THIS_WEEK', label: 'This Week' },
  { key: 'LAST_7_DAYS', label: 'Last 7 Days' },
  { key: 'PREVIOUS_WEEK', label: 'Previous Week' },
  { key: 'THIS_MONTH', label: 'This Month' },
  { key: 'PREVIOUS_MONTH', label: 'Previous Month' },
  { key: 'LAST_3_MONTHS', label: 'Last 3 Months' },
  { key: 'LAST_6_MONTHS', label: 'Last 6 Months' },
];

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtShortDisplay(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function computePresetRange(key: PresetKey): { from: string; to: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (key) {
    case 'TODAY':
      return { from: fmtDate(today), to: fmtDate(today) };
    case 'YESTERDAY': {
      const y = new Date(today);
      y.setDate(today.getDate() - 1);
      return { from: fmtDate(y), to: fmtDate(y) };
    }
    case 'THIS_WEEK': {
      const diffToSun = today.getDay();
      const start = new Date(today);
      start.setDate(today.getDate() - diffToSun);
      return { from: fmtDate(start), to: fmtDate(today) };
    }
    case 'LAST_7_DAYS': {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      return { from: fmtDate(start), to: fmtDate(today) };
    }
    case 'PREVIOUS_WEEK': {
      const diffToSun = today.getDay();
      const thisSun = new Date(today);
      thisSun.setDate(today.getDate() - diffToSun);
      const prevSun = new Date(thisSun);
      prevSun.setDate(thisSun.getDate() - 7);
      const prevSat = new Date(thisSun);
      prevSat.setDate(thisSun.getDate() - 1);
      return { from: fmtDate(prevSun), to: fmtDate(prevSat) };
    }
    case 'THIS_MONTH': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { from: fmtDate(start), to: fmtDate(end) };
    }
    case 'PREVIOUS_MONTH': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { from: fmtDate(start), to: fmtDate(end) };
    }
    case 'LAST_3_MONTHS': {
      const start = new Date(today.getFullYear(), today.getMonth() - 2, 1);
      return { from: fmtDate(start), to: fmtDate(today) };
    }
    case 'LAST_6_MONTHS': {
      const start = new Date(today.getFullYear(), today.getMonth() - 5, 1);
      return { from: fmtDate(start), to: fmtDate(today) };
    }
  }
}

export const CreatedDateRangePicker: React.FC<CreatedDateRangePickerProps> = ({
  createdFrom,
  createdTo,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const now = new Date();
  const todayIso = fmtDate(now);

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [draftFrom, setDraftFrom] = useState<string>(createdFrom || '');
  const [draftTo, setDraftTo] = useState<string>(createdTo || '');
  const [activePreset, setActivePreset] = useState<PresetKey | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftFrom(createdFrom || '');
      setDraftTo(createdTo || '');
      if (createdFrom) {
        const [y, m] = createdFrom.split('-').map(Number);
        if (y && m) {
          setViewYear(y);
          setViewMonth(m - 1);
        }
      }
    }
  }, [isOpen, createdFrom, createdTo]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();

  const handleDayClick = (iso: string) => {
    setActivePreset(null);
    if (!draftFrom || (draftFrom && draftTo && draftFrom !== draftTo)) {
      setDraftFrom(iso);
      setDraftTo(iso);
      return;
    }
    if (draftFrom === draftTo) {
      if (iso < draftFrom) {
        setDraftTo(draftFrom);
        setDraftFrom(iso);
      } else {
        setDraftTo(iso);
      }
    }
  };

  const handleSelectPreset = (key: PresetKey) => {
    const { from, to } = computePresetRange(key);
    setDraftFrom(from);
    setDraftTo(to);
    setActivePreset(key);
    const [y, m] = from.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleApply = () => {
    onChange({
      createdFrom: draftFrom || undefined,
      createdTo: draftTo || draftFrom || undefined,
    });
    setIsOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDraftFrom('');
    setDraftTo('');
    setActivePreset(null);
    onChange({ createdFrom: undefined, createdTo: undefined });
    setIsOpen(false);
  };

  const hasFilter = Boolean(createdFrom || createdTo);
  const triggerLabel = !hasFilter
    ? 'Ngày nhập'
    : createdFrom === createdTo || !createdTo
      ? fmtShortDisplay(createdFrom || createdTo || '')
      : `${fmtShortDisplay(createdFrom!)} - ${fmtShortDisplay(createdTo!)}`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-xl border transition-colors cursor-pointer ${
          hasFilter
            ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-semibold'
            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
        }`}
        title="Chọn ngày hoặc khoảng thời gian nhập Lead"
      >
        <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
        <span>{triggerLabel}</span>
        {hasFilter && (
          <span
            role="button"
            tabIndex={0}
            onClick={handleClear}
            className="ml-0.5 p-0.5 rounded-full hover:bg-indigo-200/70 text-indigo-600"
            title="Xóa lọc ngày"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 z-50 w-[430px] max-w-[92vw] bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-black tracking-wider text-slate-700 uppercase">
              Calendar
            </span>
            {draftFrom && (
              <span className="text-[11px] font-mono font-semibold text-indigo-600">
                {draftFrom === draftTo || !draftTo
                  ? fmtShortDisplay(draftFrom)
                  : `${fmtShortDisplay(draftFrom)} → ${fmtShortDisplay(draftTo)}`}
              </span>
            )}
          </div>

          {/* Body: Calendar (Left) + Preset Filters (Right) */}
          <div className="grid grid-cols-1 sm:grid-cols-12">
            {/* Calendar Grid */}
            <div className="sm:col-span-7 p-3.5 border-b sm:border-b-0 sm:border-r border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black text-slate-800">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={prevMonth}
                    className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-y-1 text-center mb-1">
                {WEEKDAYS.map((w, idx) => (
                  <div key={idx} className="text-[10px] font-bold text-slate-400 py-1">
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-1 text-center">
                {Array.from({ length: firstDayOffset }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
                    day
                  ).padStart(2, '0')}`;
                  const isStart = draftFrom === iso;
                  const isEnd = draftTo === iso;
                  const isInRange =
                    Boolean(draftFrom && draftTo) && iso > draftFrom && iso < draftTo;
                  const isToday = iso === todayIso;

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => handleDayClick(iso)}
                      className={`h-8 text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                        isStart || isEnd
                          ? 'bg-indigo-600 text-white rounded-full font-bold shadow-xs'
                          : isInRange
                            ? 'bg-indigo-100/80 text-indigo-800'
                            : isToday
                              ? 'border border-slate-400 rounded-full text-slate-900 hover:bg-slate-100'
                              : 'text-slate-700 hover:bg-slate-100 rounded-full'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preset Filters */}
            <div className="sm:col-span-5 p-3 bg-slate-50/40">
              <div className="text-[11px] font-bold text-slate-800 mb-2 px-2">Preset Filters</div>
              <div className="space-y-0.5">
                {PRESET_LIST.map((preset) => {
                  const isActive = activePreset === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleSelectPreset(preset.key)}
                      className={`w-full text-left px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-indigo-100 text-indigo-700 font-bold'
                          : 'text-slate-600 hover:bg-slate-100 font-medium'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between gap-2 bg-white">
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              Reset
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-indigo-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
