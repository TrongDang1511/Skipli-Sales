/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/LeadIdBadge.tsx
 * VAI TRÒ: Hiển thị mã Lead ID kèm màu sắc phân biệt nguồn tạo (IN-xxxx / AI-xxxx)
 * ==============================================================================
 */

import React from 'react';

interface LeadIdBadgeProps {
  leadCustomId: string;
}

export const LeadIdBadge: React.FC<LeadIdBadgeProps> = ({ leadCustomId }) => {
  const isAiLead = leadCustomId.startsWith('AI-');
  const isInputLead = leadCustomId.startsWith('IN-');

  const badgeStyle = isAiLead
    ? 'bg-violet-50 text-violet-700 border-violet-200'
    : isInputLead
      ? 'bg-slate-100 text-slate-700 border-slate-200'
      : 'bg-white text-slate-600 border-slate-200/80';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[11px] font-bold whitespace-nowrap ${badgeStyle}`}
      title={
        isAiLead
          ? 'Lead do AI tự động quét/tạo'
          : isInputLead
            ? 'Lead do nhân viên nhập tay / Import'
            : 'Mã Lead theo quy tắc cũ'
      }
    >
      {leadCustomId}
    </span>
  );
};

export default LeadIdBadge;
