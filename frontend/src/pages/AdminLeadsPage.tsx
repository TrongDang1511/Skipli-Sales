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
import { ExcelImportModal } from '../components/lead/ExcelImportModal';
import { PageHeader } from '../components/layout/AppShell';
import { useSplitPaneWidth } from '../hooks/useSplitPaneWidth';
import { Lead } from '../types/lead.types';

export const AdminLeadsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const { leftWidthPercent, splitContainerRef, startDragging } = useSplitPaneWidth(60);

  // State lọc được kích hoạt từ thẻ KPI (đồng bộ trực tiếp với URL ?assignedTo=...)
  const [activeKpiFilter, setActiveKpiFilter] = useState<string | undefined>(
    () => searchParams.get('assignedTo')?.trim() || undefined
  );

  useEffect(() => {
    const urlAssigned = searchParams.get('assignedTo')?.trim() || undefined;
    setActiveKpiFilter(urlAssigned);
  }, [searchParams]);

  // Định dạng ngày hôm nay theo tiếng Việt chuẩn (VD: "Thứ Hai, 23/11/2026")
  const rawFormatted = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());
  const displayDate = rawFormatted.charAt(0).toUpperCase() + rawFormatted.slice(1);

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

      {/* MAIN CONTENT: SPLIT VIEW BẢNG TRÁI + TIMELINE PHẢI (KHÔNG PHỦ MỜ) */}
      <main className="p-4 sm:p-5 space-y-4 flex-1 min-w-0">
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
            <AdminLeadDataTable
              onOpenImportModal={() => setIsImportModalOpen(true)}
              refreshTrigger={refreshTrigger}
              externalSalesFilter={activeKpiFilter}
              onClearExternalFilter={() => setActiveKpiFilter(undefined)}
              selectedLeadId={selectedLead?.id || null}
              onSelectLead={(lead) => setSelectedLead(lead)}
            />
          </div>

          {selectedLead && (
            <>
              <div
                onMouseDown={startDragging}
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

        {/* Modal Import Excel */}
        <ExcelImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onImported={() => {
            setRefreshTrigger((prev) => prev + 1);
          }}
        />
      </main>
    </>
  );
};
