/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/pages/SalesLeadsPage.tsx
 * PHÂN LOẠI: PAGE COMPONENT (TRANG CHUYÊN SÂU QUẢN LÝ LEADS NHÀ HÀNG)
 * VAI TRÒ: Tuyến Đường /workspace/leads - 4 Thẻ KPI Tóm Tắt, LeadDataTable Thực Chiến & QuickAddLeadModal
 * ==============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  UserCheck,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LeadDataTable } from '../components/lead/LeadDataTable';
import { LeadPowerWorkspace } from '../components/lead/LeadPowerWorkspace';
import { QuickAddLeadModal } from '../components/lead/QuickAddLeadModal';
import { ExcelImportModal } from '../components/lead/ExcelImportModal';
import { PageHeader } from '../components/layout/AppShell';
import { KpiMetricCard } from '../components/common/KpiMetricCard';
import { leadApi } from '../services/lead.api';
import { Lead } from '../types/lead.types';
import { getLocalDateString } from '@/lib/utils';

export const SalesLeadsPage: React.FC = () => {
  const { user } = useAuth();
  const today = getLocalDateString();

  // Định dạng ngày hôm nay theo tiếng Việt chuẩn (VD: "Thứ Hai, 23/11/2026")
  const rawFormatted = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());
  const displayDate = rawFormatted.charAt(0).toUpperCase() + rawFormatted.slice(1);

  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // State Power Calling Split View + Resizable Divider + Arrow Navigation
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [visibleLeads, setVisibleLeads] = useState<Lead[]>([]);
  const [leftWidthPercent, setLeftWidthPercent] = useState(60);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  // Phím tắt mũi tên Lên/Xuống để chuyển nhanh giữa các Lead trong bảng trái
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedLead || visibleLeads.length === 0) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const idx = visibleLeads.findIndex((l) => l.id === selectedLead.id);
        if (idx === -1) return;
        e.preventDefault();
        const nextIdx =
          e.key === 'ArrowDown'
            ? Math.min(idx + 1, visibleLeads.length - 1)
            : Math.max(idx - 1, 0);
        setSelectedLead(visibleLeads[nextIdx]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLead, visibleLeads]);

  // Xử lý kéo giãn thanh chia Split View (45% - 75%)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const rawPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(75, Math.max(45, rawPercent));
      setLeftWidthPercent(clamped);
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.style.cursor = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Thống kê nhanh 4 thẻ KPI dựa trên dữ liệu thật
  const [stats, setStats] = useState({
    total: 0,
    newLeads: 0,
    wonLeads: 0,
    followUpDue: 0,
    followUpToday: 0,
    followUpOverdue: 0,
    conversionRate: '0.0%',
  });

  const loadStats = async () => {
    try {
      const res = await leadApi.getLeads({ page: 1, limit: 100 });
      const items = res.items || [];
      const total = res.total || 0;
      const newCount = items.filter((l) => l.status === 'NEW').length;
      const wonCount = items.filter((l) => l.status === 'WON').length;

      // 1. Khách cần gọi HÔM NAY (chưa kết thúc deal)
      const todayLeads = items.filter(
        (l) =>
          l.nextCallDate &&
          l.nextCallDate.slice(0, 10) === today &&
          l.status !== 'WON' &&
          l.status !== 'LOST'
      ).length;

      // 2. Khách QUÁ HẠN chưa gọi (chưa kết thúc deal)
      const overdueLeads = items.filter(
        (l) =>
          l.nextCallDate &&
          l.nextCallDate.slice(0, 10) < today &&
          l.status !== 'WON' &&
          l.status !== 'LOST'
      ).length;

      // 3. Tổng số khách cần xử lý bám đuổi (Hôm nay + Quá hạn)
      const followUpCount = todayLeads + overdueLeads;
      const convRate = total > 0 ? ((wonCount / total) * 100).toFixed(1) + '%' : '0.0%';

      setStats({
        total,
        newLeads: newCount,
        wonLeads: wonCount,
        followUpDue: followUpCount,
        followUpToday: todayLeads,
        followUpOverdue: overdueLeads,
        conversionRate: convRate,
      });
    } catch {
      // Giữ im lặng cho stat cards nếu lỗi
    }
  };

  useEffect(() => {
    loadStats();
  }, [refreshTrigger]);

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <PageHeader
        breadcrumbs={['Bàn Làm Việc', 'Tiếp Cận Nhà Hàng', 'Leads Của Tôi']}
        title="Leads Của Tôi"
        actions={
          <>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#071E3D]/5 border border-[#071E3D]/15 text-xs text-[#071E3D] font-mono font-bold">
              <UserCheck className="w-3.5 h-3.5 text-sky-600" />
              <span>Prefix: {user?.salesPrefix || 'TR'}</span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{displayDate}</span>
            </div>
          </>
        }
      />

      {/* MAIN CONTENT */}
      <main className="p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiMetricCard
            tone="navy"
            label="CONVERSION RATE"
            value={stats.conversionRate}
            subtext={
              <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {stats.wonLeads} hợp đồng đã ký
              </span>
            }
          />

          <KpiMetricCard
            tone="sky"
            label="TOTAL LEADS"
            value={stats.total.toLocaleString()}
            subtext={`Toàn bộ quán mang tiền tố [${user?.salesPrefix || 'TR'}]`}
          />

          <KpiMetricCard
            tone="slate"
            label="NEW LEADS"
            value={stats.newLeads}
            subtext="Chưa thực hiện cuộc gọi đầu"
          />

          <KpiMetricCard
            tone={stats.followUpOverdue > 0 ? 'rose' : 'amber'}
            label="FOLLOW-UP DUE"
            value={stats.followUpDue}
            subtext={
              stats.followUpDue === 0
                ? 'Đã hoàn thành gọi hôm nay'
                : `${stats.followUpToday} hôm nay${
                    stats.followUpOverdue > 0 ? ` • ${stats.followUpOverdue} quá hạn` : ''
                  }`
            }
          />
        </div>

        {/* SPLIT VIEW POWER CALLING: BẢNG TRÁI + WORKSPACE PHẢI */}
        <div
          ref={splitContainerRef}
          className="flex flex-col lg:flex-row items-start gap-4 lg:gap-0"
        >
          <div
            className="w-full min-w-0 transition-[width] duration-150"
            style={
              selectedLead && typeof window !== 'undefined' && window.innerWidth >= 1024
                ? { width: `${leftWidthPercent}%` }
                : undefined
            }
          >
            <LeadDataTable
              onOpenAddModal={() => setIsAddLeadModalOpen(true)}
              onOpenImportModal={() => setIsImportModalOpen(true)}
              refreshTrigger={refreshTrigger}
              onLeadUpdated={loadStats}
              selectedLeadId={selectedLead?.id || null}
              onSelectLead={(lead) => setSelectedLead(lead)}
              onLeadsLoaded={(items) => setVisibleLeads(items)}
            />
          </div>

          {selectedLead && (
            <>
              {/* Thanh chia kéo giãn (chỉ hiện trên màn hình lớn) */}
              <div
                onMouseDown={() => {
                  isDraggingRef.current = true;
                  document.body.style.cursor = 'col-resize';
                }}
                className="hidden lg:flex w-3 self-stretch items-center justify-center cursor-col-resize group select-none shrink-0"
                title="Kéo để điều chỉnh độ rộng bảng"
              >
                <div className="w-1 h-14 rounded-full bg-slate-200 group-hover:bg-sky-500 transition-colors" />
              </div>

              <div className="w-full lg:flex-1 min-w-0">
                <LeadPowerWorkspace
                  lead={selectedLead}
                  onClose={() => setSelectedLead(null)}
                  onLeadSynced={(updatedLead) => {
                    setSelectedLead(updatedLead);
                    setRefreshTrigger((prev) => prev + 1);
                  }}
                />
              </div>
            </>
          )}
        </div>
      </main>

      {/* Modal Thêm Lead Tốc Độ Cao */}
      <QuickAddLeadModal
        isOpen={isAddLeadModalOpen}
        onClose={() => setIsAddLeadModalOpen(false)}
        onLeadCreated={() => {
          setRefreshTrigger((prev) => prev + 1);
        }}
      />

      {/* Modal Import Excel */}
      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImported={() => {
          setRefreshTrigger((prev) => prev + 1);
        }}
      />
    </div>
  );
};

export default SalesLeadsPage;
