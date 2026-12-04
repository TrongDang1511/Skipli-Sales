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
import { AdminLeadDataTable } from '../components/lead/AdminLeadDataTable';
import { LeadPowerWorkspace } from '../components/lead/LeadPowerWorkspace';
import { LeadCreateSidePanel } from '../components/lead/LeadCreateSidePanel';
import { ExcelImportModal } from '../components/lead/ExcelImportModal';
import { useSplitPaneWidth } from '../hooks/useSplitPaneWidth';
import { Lead } from '../types/lead.types';

export const AdminLeadsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);
  const { leftWidthPercent, setLeftWidthPercent, splitContainerRef, startDragging } =
    useSplitPaneWidth(60, 45, 80);
  const isRightPanelOpen = isCreatePanelOpen || Boolean(selectedLead);

  // State lọc được kích hoạt từ thẻ KPI (đồng bộ trực tiếp với URL ?assignedTo=...)
  const [activeKpiFilter, setActiveKpiFilter] = useState<string | undefined>(
    () => searchParams.get('assignedTo')?.trim() || undefined
  );

  useEffect(() => {
    const urlAssigned = searchParams.get('assignedTo')?.trim() || undefined;
    setActiveKpiFilter(urlAssigned);
  }, [searchParams]);

  return (
    <>
      {/* MAIN CONTENT: ĐÔN SÁT LÊN TRÊN, SPLIT VIEW BẢNG TRÁI + WORKSPACE PHẢI */}
      <main className="p-2 sm:p-2.5 space-y-2 flex-1 min-w-0">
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
            <AdminLeadDataTable
              onOpenImportModal={() => setIsImportModalOpen(true)}
              onOpenCreatePanel={() => {
                setSelectedLead(null);
                setIsCreatePanelOpen(true);
                setLeftWidthPercent(74);
              }}
              refreshTrigger={refreshTrigger}
              externalSalesFilter={activeKpiFilter}
              onClearExternalFilter={() => setActiveKpiFilter(undefined)}
              selectedLeadId={selectedLead?.id || null}
              onSelectLead={(lead) => {
                if (!selectedLead) {
                  setLeftWidthPercent(60);
                }
                setIsCreatePanelOpen(false);
                setSelectedLead(lead);
              }}
            />
          </div>

          {isRightPanelOpen && (
            <>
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
