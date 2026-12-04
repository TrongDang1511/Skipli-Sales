/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/pages/SalesLeadsPage.tsx
 * PHÂN LOẠI: PAGE COMPONENT (TRANG CHUYÊN SÂU QUẢN LÝ LEADS NHÀ HÀNG)
 * VAI TRÒ: Tuyến Đường /workspace/leads - 4 Thẻ KPI Tóm Tắt, LeadDataTable Thực Chiến & QuickAddLeadModal
 * ==============================================================================
 */

import React, { useState, useEffect } from 'react';
import { LeadDataTable } from '../components/lead/LeadDataTable';
import { LeadPowerWorkspace } from '../components/lead/LeadPowerWorkspace';
import { LeadCreateSidePanel } from '../components/lead/LeadCreateSidePanel';
import { ExcelImportModal } from '../components/lead/ExcelImportModal';
import { useSplitPaneWidth } from '../hooks/useSplitPaneWidth';
import { Lead } from '../types/lead.types';

export const SalesLeadsPage: React.FC = () => {
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // State Power Calling Split View + Create Side Panel + Resizable Divider
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);
  const [visibleLeads, setVisibleLeads] = useState<Lead[]>([]);
  const { leftWidthPercent, setLeftWidthPercent, splitContainerRef, startDragging } =
    useSplitPaneWidth(60, 45, 80);
  const isRightPanelOpen = isCreatePanelOpen || Boolean(selectedLead);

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

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* MAIN CONTENT: ĐÔN SÁT LÊN TRÊN, TẬP TRUNG 100% CHO BẢNG & WORKSPACE */}
      <main className="p-2 sm:p-2.5 space-y-2 flex-1 min-w-0">
        {/* SPLIT VIEW POWER CALLING: BẢNG TRÁI + WORKSPACE PHẢI */}
        <div
          ref={splitContainerRef}
          className="flex flex-col lg:flex-row items-stretch gap-4 lg:gap-0 min-h-[calc(100vh-20px)]"
        >
          <div
            className="w-full min-w-0 transition-[width] duration-150"
            style={
              isRightPanelOpen && typeof window !== 'undefined' && window.innerWidth >= 1024
                ? { width: `${leftWidthPercent}%` }
                : undefined
            }
          >
            <LeadDataTable
              onOpenImportModal={() => setIsImportModalOpen(true)}
              onOpenCreatePanel={() => {
                setSelectedLead(null);
                setIsCreatePanelOpen(true);
                setLeftWidthPercent(74);
              }}
              refreshTrigger={refreshTrigger}
              selectedLeadId={selectedLead?.id || null}
              onSelectLead={(lead) => {
                if (!selectedLead) {
                  setLeftWidthPercent(60);
                }
                setIsCreatePanelOpen(false);
                setSelectedLead(lead);
              }}
              onLeadsLoaded={(items) => setVisibleLeads(items)}
            />
          </div>

          {isRightPanelOpen && (
            <>
              {/* Thanh chia kéo giãn (chỉ hiện trên màn hình lớn) */}
              <div
                onMouseDown={startDragging}
                className="hidden lg:flex w-3 self-stretch items-center justify-center cursor-col-resize group select-none shrink-0"
                title="Kéo để điều chỉnh độ rộng bảng"
              >
                <div className="w-1 h-14 rounded-full bg-slate-200 group-hover:bg-sky-500 transition-colors" />
              </div>

              <div className="w-full lg:flex-1 min-w-0 lg:relative">
                <div className="lg:absolute lg:inset-0 flex flex-col">
                  {isCreatePanelOpen ? (
                    <LeadCreateSidePanel
                      onClose={() => setIsCreatePanelOpen(false)}
                      onLeadCreated={(created, keepOpen) => {
                        if (!keepOpen) {
                          setIsCreatePanelOpen(false);
                          setSelectedLead(created);
                        }
                        setRefreshTrigger((prev) => prev + 1);
                      }}
                    />
                  ) : (
                    selectedLead && (
                      <LeadPowerWorkspace
                        lead={selectedLead}
                        onClose={() => setSelectedLead(null)}
                        onLeadSynced={(updatedLead) => {
                          setSelectedLead(updatedLead);
                          setRefreshTrigger((prev) => prev + 1);
                        }}
                      />
                    )
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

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
