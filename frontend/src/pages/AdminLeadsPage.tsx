/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/pages/AdminLeadsPage.tsx
 * PHÂN LOẠI: PAGE COMPONENT (TRANG QUẢN TRỊ & PHÂN BỔ LEADS TOÀN CÔNG TY)
 * VAI TRÒ: Tuyến Đường /leads - Topbar Header chuẩn hệ thống, 4 Thẻ KPI Quản Trị Tràn Đầy Không Gian & AdminLeadDataTable
 * ==============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { AdminLeadDataTable } from '../components/lead/AdminLeadDataTable';
import { LeadPowerWorkspace } from '../components/lead/LeadPowerWorkspace';
import { QuickAddLeadModal } from '../components/lead/QuickAddLeadModal';
import { ExcelImportModal } from '../components/lead/ExcelImportModal';
import { PageHeader } from '../components/layout/AppShell';
import { KpiMetricCard } from '../components/common/KpiMetricCard';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { leadApi } from '../services/lead.api';
import { Lead } from '../types/lead.types';

export const AdminLeadsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // State lọc được kích hoạt từ thẻ KPI (đồng bộ trực tiếp với URL ?assignedTo=...)
  const [activeKpiFilter, setActiveKpiFilter] = useState<string | undefined>(
    () => searchParams.get('assignedTo')?.trim() || undefined
  );
  const [kpiClickTick, setKpiClickTick] = useState(0);

  useEffect(() => {
    const urlAssigned = searchParams.get('assignedTo')?.trim() || undefined;
    setActiveKpiFilter(urlAssigned);
  }, [searchParams]);

  // 4 Thẻ KPI Cấp Quản Trị
  const [kpis, setKpis] = useState({
    totalLeads: 0,
    unassignedLeads: 0,
    activePipeline: 0,
    totalWonValue: 0,
  });

  // Định dạng ngày hôm nay theo tiếng Việt chuẩn (VD: "Thứ Hai, 23/11/2026")
  const rawFormatted = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());
  const displayDate = rawFormatted.charAt(0).toUpperCase() + rawFormatted.slice(1);

  // Tải số liệu KPI toàn công ty
  const loadKpis = async () => {
    try {
      const res = await leadApi.getLeads({ page: 1, limit: 100 });
      const items = res.items || [];
      const total = res.total || 0;

      const unassigned = items.filter(
        (l) => !l.assignedTo || l.assignedTo.trim() === '' || l.assignedTo === 'UNASSIGNED'
      ).length;
      const active = items.filter((l) => l.status !== 'WON' && l.status !== 'LOST').length;
      const wonValue = items
        .filter((l) => l.status === 'WON')
        .reduce((sum, l) => sum + (Number(l.dealValue) || 0), 0);

      setKpis({
        totalLeads: total,
        unassignedLeads: unassigned,
        activePipeline: active,
        totalWonValue: wonValue,
      });
    } catch (err) {
      console.error('Lỗi tải dữ liệu KPI toàn công ty:', err);
    }
  };

  useEffect(() => {
    loadKpis();
  }, [refreshTrigger]);

  return (
    <>
      <PageHeader
        breadcrumbs={['Bàn Làm Việc', 'Đội Ngũ & CRM', 'Leads Nhà Hàng']}
        title="Quản Lý & Phân Bổ Leads Toàn Công Ty"
        actions={
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 font-medium">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{displayDate}</span>
          </div>
        }
      />

      {/* MAIN CONTENT */}
      <main className="p-6 sm:p-8 space-y-6 flex-1 min-w-0">
        {/* 4 THẺ KPI TOÀN CÔNG TY (Total Won Revenue làm Anchor Deep Navy) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiMetricCard
            tone="navy"
            label="TOTAL WON REVENUE"
            value={`$${kpis.totalWonValue.toLocaleString()}`}
            subtext="Doanh thu chốt hợp đồng"
          />

          <KpiMetricCard
            tone="sky"
            active={activeKpiFilter === undefined && !searchParams.get('status')}
            onClick={() => {
              setActiveKpiFilter(undefined);
              setKpiClickTick((t) => t + 1);
            }}
            title="Nhấp để xem toàn bộ danh sách"
            label="TOTAL LEADS"
            value={kpis.totalLeads}
            subtext="Toàn bộ nhà hàng trên sàn"
          />

          <KpiMetricCard
            tone="amber"
            active={activeKpiFilter === 'UNASSIGNED'}
            onClick={() => {
              setActiveKpiFilter(activeKpiFilter === 'UNASSIGNED' ? undefined : 'UNASSIGNED');
              setKpiClickTick((t) => t + 1);
            }}
            title="Nhấp để lọc danh sách các quán chưa có người phụ trách"
            label="UNASSIGNED"
            value={kpis.unassignedLeads}
            subtext={
              <span className="text-amber-700/90">
                {activeKpiFilter === 'UNASSIGNED'
                  ? '✓ Đang lọc quán chưa giao'
                  : 'Nhấp để lọc phân công'}
              </span>
            }
          />

          <KpiMetricCard
            tone="slate"
            label="ACTIVE PIPELINE"
            value={kpis.activePipeline}
            subtext="Đang được Sales bám đuổi"
          />
        </div>

        {/* =================================================================== */}
        {/* BẢNG DỮ LIỆU ADMIN DATA TABLE TRÀN ĐẦY MÀN HÌNH                    */}
        {/* =================================================================== */}
        <AdminLeadDataTable
          onOpenAddModal={() => setIsAddLeadModalOpen(true)}
          onOpenImportModal={() => setIsImportModalOpen(true)}
          refreshTrigger={refreshTrigger}
          onLeadUpdated={loadKpis}
          externalSalesFilter={activeKpiFilter}
          externalFilterTrigger={kpiClickTick}
          onClearExternalFilter={() => setActiveKpiFilter(undefined)}
          selectedLeadId={selectedLead?.id || null}
          onSelectLead={(lead) => setSelectedLead(lead)}
        />

        {/* Drawer Timeline & Ghi Chú Power Calling cho Admin */}
        <Sheet
          open={Boolean(selectedLead)}
          onOpenChange={(open) => {
            if (!open) setSelectedLead(null);
          }}
        >
          <SheetContent
            side="right"
            className="w-full sm:max-w-[460px] p-0 border-l border-slate-200 overflow-hidden [&>button]:hidden"
          >
            <SheetTitle className="sr-only">Lịch sử ghi chú cuộc gọi</SheetTitle>
            {selectedLead && (
              <LeadPowerWorkspace
                variant="drawer"
                lead={selectedLead}
                onClose={() => setSelectedLead(null)}
                onLeadSynced={(updatedLead) => {
                  setSelectedLead(updatedLead);
                  setRefreshTrigger((prev) => prev + 1);
                  loadKpis();
                }}
              />
            )}
          </SheetContent>
        </Sheet>

        {/* Modal Thêm Lead Nhanh */}
        <QuickAddLeadModal
          isOpen={isAddLeadModalOpen}
          onClose={() => setIsAddLeadModalOpen(false)}
          onLeadCreated={() => {
            setRefreshTrigger((prev) => prev + 1);
            loadKpis();
          }}
        />

        {/* Modal Import Excel */}
        <ExcelImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onImported={() => {
            setRefreshTrigger((prev) => prev + 1);
            loadKpis();
          }}
        />
      </main>
    </>
  );
};
