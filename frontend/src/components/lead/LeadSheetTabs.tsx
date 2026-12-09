/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/LeadSheetTabs.tsx
 * PHÂN LOẠI: UI COMPONENT (THANH LỌC 7 TRẠNG THÁI KIỂU GIẤY NOTE)
 * ==============================================================================
 */

import React from 'react';
import {
  LEAD_STATUS_FILTER_TABS,
  LeadStatusCounts,
  LeadStatusFilterKey,
} from '../../types/lead.types';

interface LeadSheetTabsProps {
  activeStatus: LeadStatusFilterKey;
  counts: LeadStatusCounts;
  onChangeStatus: (status: LeadStatusFilterKey) => void;
}

export const LeadSheetTabs: React.FC<LeadSheetTabsProps> = ({
  activeStatus,
  counts,
  onChangeStatus,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Bộ lọc 7 trạng thái Leads"
      className="flex items-end gap-1 border-b border-slate-200/90 px-2.5 pt-2 bg-slate-100/70 rounded-t-2xl overflow-x-auto"
    >
      {LEAD_STATUS_FILTER_TABS.map((tab) => {
        const isActive = activeStatus === tab.key;
        const count = counts[tab.key] ?? 0;

        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChangeStatus(tab.key)}
            className={`inline-flex items-center gap-1 px-2 py-1.5 text-[10.5px] font-bold rounded-t-lg border border-b-0 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'bg-white text-[#071E3D] border-slate-300/90 shadow-sm -mb-px pb-[7px] relative z-10'
                : `${tab.noteBgClass} opacity-85 hover:opacity-100 mb-0.5 shadow-2xs`
            }`}
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${tab.dotClass}`} />
            <span>{tab.label}</span>
            <span
              className={`px-1 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums ${
                isActive ? tab.activeBadgeClass : 'bg-white/75 text-slate-700'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
