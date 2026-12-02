/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/AdminLeadDataTable.tsx
 * PHÂN LOẠI: UI COMPONENT (BẢNG EXCEL SHEET QUẢN TRỊ - KHÔNG PHÂN TRANG + INLINE EDIT)
 * ==============================================================================
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Trash2,
  RefreshCw,
  Plus,
  Loader2,
  Users,
  CheckSquare,
  Square,
  X,
  FileSpreadsheet,
  Download,
  Globe,
  Share2,
  Pencil,
} from 'lucide-react';
import { leadApi, extractApiErrorMessage } from '../../services/lead.api';
import { authApi, UserProfile } from '../../services/auth.api';
import {
  Lead,
  LeadStatus,
  LeadStatusFilterKey,
  LeadStatusCounts,
  LEAD_STATUS_CONFIG,
  LEAD_STATUS_FILTER_TABS,
  FOLLOW_UP_STATUSES,
  US_STATES,
  UpdateLeadInput,
} from '../../types/lead.types';
import { useToast } from '../../contexts/ToastContext';
import { LeadSheetTabs } from './LeadSheetTabs';
import { EditableExcelCell } from './EditableExcelCell';
import { formatUsPhoneNumber } from './QuickAddLeadModal';
import { AdminAssignDropdown } from './AdminAssignDropdown';
import { WonDealModal } from './WonDealModal';
import { LostReasonModal } from './LostReasonModal';
import { exportLeadsToExcel } from '../../utils/excelLeadParser';
import { getLocalDateString } from '@/lib/utils';

const VALID_STATUS_FILTERS: LeadStatusFilterKey[] = [
  'ALL',
  'NEW',
  'CALLING',
  'LOW_INTERESTED',
  'HIGH_INTERESTED',
  'HOT_LEAD',
  'WON',
  'LOST',
];

const parseValidStatusFilter = (raw: string | null): LeadStatusFilterKey =>
  raw && VALID_STATUS_FILTERS.includes(raw as LeadStatusFilterKey)
    ? (raw as LeadStatusFilterKey)
    : 'ALL';

const EMPTY_COUNTS: LeadStatusCounts = {
  ALL: 0,
  NEW: 0,
  CALLING: 0,
  LOW_INTERESTED: 0,
  HIGH_INTERESTED: 0,
  HOT_LEAD: 0,
  WON: 0,
  LOST: 0,
};

interface AdminLeadDataTableProps {
  onOpenAddModal?: () => void;
  onOpenImportModal?: () => void;
  refreshTrigger?: number;
  onLeadUpdated?: () => void;
  externalSalesFilter?: string;
  onClearExternalFilter?: () => void;
  selectedLeadId?: string | null;
  onSelectLead?: (lead: Lead) => void;
}

export const AdminLeadDataTable: React.FC<AdminLeadDataTableProps> = ({
  onOpenAddModal,
  onOpenImportModal,
  refreshTrigger = 0,
  onLeadUpdated,
  externalSalesFilter,
  onClearExternalFilter,
  selectedLeadId = null,
  onSelectLead,
}) => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getLocalDateString();

  const toastRef = useRef(toast);
  toastRef.current = toast;
  const onLeadUpdatedRef = useRef(onLeadUpdated);
  onLeadUpdatedRef.current = onLeadUpdated;

  // State danh sách (Không phân trang)
  const [leads, setLeads] = useState<Lead[]>([]);
  const [statusCounts, setStatusCounts] = useState<LeadStatusCounts>(EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [salesList, setSalesList] = useState<UserProfile[]>([]);

  // Bộ lọc
  const [statusFilter, setStatusFilter] = useState<LeadStatusFilterKey>(() =>
    parseValidStatusFilter(searchParams.get('status'))
  );
  const [salesFilter, setSalesFilter] = useState<string>(
    () => externalSalesFilter || searchParams.get('assignedTo') || 'ALL'
  );
  const [stateFilter, setStateFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Checkbox chọn nhiều & Bàn giao hàng loạt
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetSalesId, setBulkTargetSalesId] = useState<string>('');
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);

  // Popup Won / Lost cho Admin khi đổi trạng thái sang WON/LOST
  const [wonModalLead, setWonModalLead] = useState<Lead | null>(null);
  const [lostModalLead, setLostModalLead] = useState<Lead | null>(null);

  useEffect(() => {
    if (externalSalesFilter !== undefined) {
      setSalesFilter(externalSalesFilter || 'ALL');
    }
  }, [externalSalesFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const nextParams = new URLSearchParams(window.location.search);
    if (statusFilter === 'ALL') nextParams.delete('status');
    else nextParams.set('status', statusFilter);

    if (salesFilter === 'ALL') nextParams.delete('assignedTo');
    else nextParams.set('assignedTo', salesFilter);

    const currentQuery = window.location.search.replace(/^\?/, '');
    if (nextParams.toString() !== currentQuery) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [statusFilter, salesFilter, setSearchParams]);

  useEffect(() => {
    const loadSales = async () => {
      try {
        const res = await authApi.getAllUsers();
        const activeSales = (res.data?.users || []).filter(
          (u: UserProfile) => u.role === 'SALES' && u.isActive
        );
        setSalesList(activeSales);
      } catch {
        // Ignore
      }
    };
    loadSales();
  }, []);

  const fetchLeads = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await leadApi.getLeads({
        page: 1,
        limit: 1000,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        assignedTo: salesFilter !== 'ALL' ? salesFilter : undefined,
        state: stateFilter || undefined,
        search: debouncedSearch || undefined,
        todayDate: today,
      });
      setLeads(res.items || []);
      if (res.statusCounts) {
        setStatusCounts(res.statusCounts);
      }
      setSelectedIds([]);
      setHasLoadedOnce(true);
    } catch (err: any) {
      toastRef.current.error(extractApiErrorMessage(err));
      setHasLoadedOnce(true);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, salesFilter, stateFilter, debouncedSearch, today]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads, refreshTrigger]);

  // Optimistic Inline Edit (không giật, tự đưa lên đầu khi đổi status)
  const handleInlineUpdate = async (
    lead: Lead,
    updates: UpdateLeadInput,
    successMessage?: string
  ) => {
    const previousLeads = [...leads];
    const previousCounts = { ...statusCounts };
    const isStatusChanged = Boolean(updates.status && updates.status !== lead.status);
    const nowIso = new Date().toISOString();

    setLeads((prev) => {
      const updatedLead = {
        ...lead,
        ...updates,
        statusUpdatedAt: isStatusChanged ? nowIso : lead.statusUpdatedAt,
      };
      if (isStatusChanged && statusFilter !== 'ALL' && updates.status !== statusFilter) {
        return prev.filter((item) => item.id !== lead.id);
      }
      if (isStatusChanged) {
        return [updatedLead, ...prev.filter((item) => item.id !== lead.id)];
      }
      return prev.map((item) => (item.id === lead.id ? updatedLead : item));
    });

    if (isStatusChanged && updates.status) {
      setStatusCounts((prev) => ({
        ...prev,
        [lead.status]: Math.max(0, (prev[lead.status] || 0) - 1),
        [updates.status!]: (prev[updates.status!] || 0) + 1,
      }));
    }

    try {
      const res = await leadApi.updateLead(lead.id, updates);
      const savedLead = res.lead;
      setLeads((prev) => {
        if (isStatusChanged && statusFilter !== 'ALL' && savedLead.status !== statusFilter) {
          return prev.filter((item) => item.id !== lead.id);
        }
        return prev.map((item) => (item.id === lead.id ? savedLead : item));
      });
      if (successMessage) toastRef.current.success(successMessage);
      onLeadUpdatedRef.current?.();
    } catch (err: any) {
      setLeads(previousLeads);
      setStatusCounts(previousCounts);
      toastRef.current.error(extractApiErrorMessage(err));
    }
  };

  const handleInlinePhoneSave = async (
    lead: Lead,
    field: 'hotline' | 'ownerPhone',
    rawVal: string
  ) => {
    const trimmed = rawVal.trim();
    if (field === 'ownerPhone' && trimmed === '') {
      await handleInlineUpdate(lead, { ownerPhone: '' });
      return;
    }

    const digits = trimmed.replace(/\D/g, '');
    const cleanDigits = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
    if (cleanDigits.length < 10) {
      toastRef.current.warning(
        `${field === 'hotline' ? 'Hotline' : 'SĐT chủ quán'} phải có đủ 10 chữ số Mỹ!`
      );
      return;
    }

    const formatted = formatUsPhoneNumber(cleanDigits);
    try {
      const checkRes = await leadApi.checkPhoneDuplicate(formatted);
      if (checkRes.isDuplicate && checkRes.existingLead?.id !== lead.id) {
        toastRef.current.error(
          checkRes.message ||
          `Số ${formatted} đã trùng với nhà hàng "${checkRes.existingLead?.restaurantName || 'Đã có'}"!`
        );
        return;
      }
    } catch {
      // Backend updateLead vẫn kiểm tra lại lần cuối
    }

    await handleInlineUpdate(lead, { [field]: formatted });
  };

  const handleStatusChange = async (lead: Lead, newStatus: LeadStatus) => {
    if (newStatus === lead.status) return;
    if (newStatus === 'WON') {
      setWonModalLead(lead);
      return;
    }
    if (newStatus === 'LOST') {
      setLostModalLead(lead);
      return;
    }

    const updates: UpdateLeadInput = { status: newStatus };
    if (FOLLOW_UP_STATUSES.includes(newStatus) && !lead.nextCallDate) {
      updates.nextCallDate = today;
    }
    await handleInlineUpdate(
      lead,
      updates,
      `Đã chuyển "${lead.restaurantName}" sang ${LEAD_STATUS_CONFIG[newStatus].label}`
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === leads.length && leads.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAssign = async () => {
    if (selectedIds.length === 0 || !bulkTargetSalesId) return;
    setIsBulkAssigning(true);
    try {
      await leadApi.bulkAssignLeads(selectedIds, bulkTargetSalesId);
      toastRef.current.success(`Đã bàn giao ${selectedIds.length} nhà hàng thành công!`);
      setSelectedIds([]);
      setBulkTargetSalesId('');
      fetchLeads();
      onLeadUpdatedRef.current?.();
    } catch (err: any) {
      toastRef.current.error(extractApiErrorMessage(err));
    } finally {
      setIsBulkAssigning(false);
    }
  };

  const handleDeleteLead = async (lead: Lead) => {
    if (!window.confirm(`Bạn có chắc muốn xóa "${lead.restaurantName}" (${lead.leadCustomId})?`)) {
      return;
    }
    const previousLeads = [...leads];
    setLeads((prev) => prev.filter((item) => item.id !== lead.id));
    setStatusCounts((prev) => ({
      ...prev,
      ALL: Math.max(0, prev.ALL - 1),
      [lead.status]: Math.max(0, (prev[lead.status] || 0) - 1),
    }));

    try {
      await leadApi.deleteLead(lead.id);
      toastRef.current.success(`Đã xóa ${lead.restaurantName}`);
      onLeadUpdatedRef.current?.();
    } catch (err: any) {
      setLeads(previousLeads);
      toastRef.current.error(extractApiErrorMessage(err));
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      exportLeadsToExcel(leads, 'Skipli_Admin_Leads');
      toastRef.current.success('Đã xuất file Excel thành công!');
    } catch (err: any) {
      toastRef.current.error(extractApiErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const activeStatusLabel =
    LEAD_STATUS_FILTER_TABS.find((t) => t.key === statusFilter)?.label || statusFilter;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* 1. THANH LỌC 7 TRẠNG THÁI KIỂU GIẤY NOTE */}
      <LeadSheetTabs
        activeStatus={statusFilter}
        counts={statusCounts}
        onChangeStatus={(st) => {
          setStatusFilter(st);
        }}
      />

      {/* 2. TOOLBAR BỘ LỌC & HÀNH ĐỘNG */}
      <div className="p-3 border-b border-slate-200 bg-white flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên quán, mã Lead, SĐT..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500"
            />
          </div>

          <select
            value={salesFilter}
            onChange={(e) => {
              setSalesFilter(e.target.value);
              if (e.target.value === 'ALL') onClearExternalFilter?.();
            }}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">Phụ trách: Tất cả</option>
            <option value="UNASSIGNED">Chưa phân công</option>
            {salesList.map((s) => (
              <option key={s.id} value={s.id}>
                [{s.salesPrefix}] {s.fullName}
              </option>
            ))}
          </select>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
          >
            <option value="">Tất cả Bang</option>
            {US_STATES.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} - {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={fetchLeads}
            title="Làm mới bảng"
            className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-sky-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
          </button>

          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Import Excel</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>Xuất Excel</span>
          </button>

          {onOpenAddModal && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#071E3D] hover:bg-[#0B2A52] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-sky-300" />
              <span>Thêm Lead Mới</span>
            </button>
          )}
        </div>
      </div>

      {/* THANH BÀN GIAO HÀNG LOẠT */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-2 bg-sky-50 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#071E3D]">
            <Users className="w-4 h-4 text-sky-600" />
            <span>Đã chọn {selectedIds.length} nhà hàng</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={bulkTargetSalesId}
              onChange={(e) => setBulkTargetSalesId(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-sky-300 bg-white text-xs"
            >
              <option value="">-- Chọn Sales bàn giao --</option>
              {salesList.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.salesPrefix}] {s.fullName}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!bulkTargetSalesId || isBulkAssigning}
              onClick={handleBulkAssign}
              className="px-3 py-1 rounded-lg bg-[#071E3D] text-white font-bold disabled:opacity-50 cursor-pointer"
            >
              {isBulkAssigning ? 'Đang giao...' : 'Bàn giao'}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. BẢNG EXCEL SHEET ĐẦY ĐỦ CỘT (KHÔNG CO CỤC, KHÔNG PHÂN TRANG) */}
      <div className="overflow-x-auto max-h-[calc(100vh-250px)] overflow-y-auto">
        <table className="w-full border-collapse text-left text-xs min-w-[2930px]">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#0F243E] text-white text-[11px] font-bold">
              <th className="px-2.5 py-2.5 border-r border-white/10 text-center min-w-[42px]">
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  {selectedIds.length > 0 && selectedIds.length === leads.length ? (
                    <CheckSquare className="w-4 h-4 text-sky-400" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[95px] whitespace-nowrap">Lead ID</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[190px] whitespace-nowrap">Business Name</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[90px] whitespace-nowrap">State</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[195px] whitespace-nowrap">Status</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[165px] whitespace-nowrap">Deal Value / Lý do Lost</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[165px] whitespace-nowrap">Hotline</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[140px] whitespace-nowrap">Owner Name</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[165px] whitespace-nowrap">Owner Phone</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[175px] whitespace-nowrap">Email</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[135px] whitespace-nowrap">Google Maps</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[135px] whitespace-nowrap">Facebook</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 text-center min-w-[85px] whitespace-nowrap">Review #</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[130px] whitespace-nowrap">POS / System</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[220px] whitespace-nowrap">AI Evaluation / Research Note</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[240px] whitespace-nowrap">Sale Note</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 text-center min-w-[95px] whitespace-nowrap">Call #</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[145px] whitespace-nowrap">Last Call Date</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[145px] whitespace-nowrap">Next Call Date</th>
              <th className="px-2.5 py-2.5 border-r border-white/10 min-w-[110px] whitespace-nowrap">Created Date</th>
              <th className="px-3 py-2.5 border-r border-white/10 min-w-[165px] whitespace-nowrap">Phụ Trách</th>
              <th className="px-2 py-2.5 text-center min-w-[56px] whitespace-nowrap">Xóa</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {!hasLoadedOnce && isLoading ? (
              <tr>
                <td colSpan={22} className="py-12 text-center text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-sky-500" />
                  Đang tải bảng dữ liệu...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={22} className="py-14 text-center text-slate-500">
                  <div className="font-semibold text-sm text-slate-700">
                    {statusFilter === 'ALL'
                      ? 'Chưa có nhà hàng nào phù hợp bộ lọc hiện tại.'
                      : `Trạng thái "${activeStatusLabel}" hiện đang trống (0 nhà hàng).`}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Bạn có thể thêm Lead mới hoặc chuyển trạng thái từ tab khác sang đây.
                  </p>
                </td>
              </tr>
            ) : (
              leads.map((lead) => {
                const isChecked = selectedIds.includes(lead.id);
                const isSelected = selectedLeadId === lead.id;
                const statusCfg = LEAD_STATUS_CONFIG[lead.status];
                const isDueHighlight =
                  lead.nextCallDate &&
                  lead.nextCallDate <= today &&
                  lead.status !== 'WON' &&
                  lead.status !== 'LOST';

                return (
                  <tr
                    key={lead.id}
                    className={`group transition-colors ${isSelected ? 'bg-sky-50/90' : 'hover:bg-slate-50/90 bg-white'
                      }`}
                  >
                    <td className="px-2.5 py-2 border-r border-slate-200/80 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleSelectOne(lead.id)}
                        className="text-slate-400 hover:text-sky-600 cursor-pointer"
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-sky-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 font-mono font-bold text-slate-700 whitespace-nowrap">
                      {lead.leadCustomId}
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 font-semibold text-slate-900">
                      <EditableExcelCell
                        value={lead.restaurantName}
                        onSave={(val) => {
                          if (!val.trim()) return;
                          return handleInlineUpdate(lead, { restaurantName: val.trim() });
                        }}
                      />
                    </td>

                    <td className="px-2 py-2 border-r border-slate-200/80 whitespace-nowrap">
                      <select
                        value={lead.state}
                        onChange={(e) => handleInlineUpdate(lead, { state: e.target.value })}
                        className="w-full min-w-[70px] bg-transparent text-xs font-semibold text-slate-700 py-1 px-1.5 rounded hover:bg-slate-100 focus:outline-none cursor-pointer"
                      >
                        {US_STATES.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.code}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-2 py-2 border-r border-slate-200/80 whitespace-nowrap">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}
                        className={`w-full min-w-[175px] text-[11px] font-bold px-2.5 py-1.5 rounded-md border focus:outline-none cursor-pointer text-center ${statusCfg
                            ? `${statusCfg.bgClass} ${statusCfg.textClass} ${statusCfg.borderClass}`
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                      >
                        {(Object.keys(LEAD_STATUS_CONFIG) as LeadStatus[]).map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-800">
                            {LEAD_STATUS_CONFIG[st].label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Deal Value (WON) / Lý do Lost (LOST) */}
                    <td
                      className={`px-3 py-2 border-r border-slate-200/80 text-center whitespace-nowrap ${lead.status === 'WON'
                          ? 'bg-[#DCFCE7]/75 text-[#15803D] font-bold'
                          : lead.status === 'LOST'
                            ? 'bg-[#FFE4E6]/75 text-[#BE123C] font-medium'
                            : 'text-slate-400'
                        }`}
                    >
                      {lead.status === 'WON' ? (
                        <EditableExcelCell
                          value={lead.dealValue ?? 0}
                          type="number"
                          className="justify-center font-bold text-[#15803D]"
                          displayRender={(v) => (
                            <span>${Number(v || 0).toLocaleString()}/năm</span>
                          )}
                          onSave={(val) => {
                            const num = Number.parseFloat(val || '0');
                            if (!num || num <= 0) {
                              toastRef.current.warning('Giá trị hợp đồng phải lớn hơn 0!');
                              return;
                            }
                            return handleInlineUpdate(lead, { dealValue: num });
                          }}
                        />
                      ) : lead.status === 'LOST' ? (
                        <EditableExcelCell
                          value={lead.lostReason || ''}
                          placeholder="Nhập lý do..."
                          className="justify-center text-[#BE123C]"
                          onSave={(val) => {
                            if (!val.trim()) return;
                            return handleInlineUpdate(lead, { lostReason: val.trim() });
                          }}
                        />
                      ) : (
                        <span>-</span>
                      )}
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-sky-700 font-medium whitespace-nowrap">
                      <EditableExcelCell
                        value={lead.hotline}
                        type="phone"
                        onSave={(val) => handleInlinePhoneSave(lead, 'hotline', val)}
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-800">
                      <EditableExcelCell
                        value={lead.ownerName || ''}
                        onSave={(val) => handleInlineUpdate(lead, { ownerName: val.trim() })}
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-sky-700 font-medium whitespace-nowrap">
                      <EditableExcelCell
                        value={lead.ownerPhone || ''}
                        type="phone"
                        onSave={(val) => handleInlinePhoneSave(lead, 'ownerPhone', val)}
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-700">
                      <EditableExcelCell
                        value={lead.ownerEmail || ''}
                        type="email"
                        onSave={(val) => handleInlineUpdate(lead, { ownerEmail: val.trim() })}
                      />
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80">
                      <div className="flex items-center gap-1">
                        <EditableExcelCell
                          value={lead.googleMapsUrl || ''}
                          className="flex-1 max-w-[100px]"
                          onSave={(val) => handleInlineUpdate(lead, { googleMapsUrl: val.trim() })}
                        />
                        {lead.googleMapsUrl && (
                          <a
                            href={lead.googleMapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-sky-600 hover:text-sky-800 shrink-0"
                            title="Mở Google Maps"
                          >
                            <Globe className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80">
                      <div className="flex items-center gap-1">
                        <EditableExcelCell
                          value={lead.facebookUrl || ''}
                          className="flex-1 max-w-[100px]"
                          onSave={(val) => handleInlineUpdate(lead, { facebookUrl: val.trim() })}
                        />
                        {lead.facebookUrl && (
                          <a
                            href={lead.facebookUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-blue-600 hover:text-blue-800 shrink-0"
                            title="Mở Facebook"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80 text-center font-mono text-slate-700">
                      <EditableExcelCell
                        value={lead.reviewCount ?? 0}
                        type="number"
                        className="justify-center"
                        onSave={(val) =>
                          handleInlineUpdate(lead, {
                            reviewCount: Math.max(0, Number.parseInt(val || '0', 10) || 0),
                          })
                        }
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-700">
                      <EditableExcelCell
                        value={lead.posSystem || 'Checking...'}
                        onSave={(val) =>
                          handleInlineUpdate(lead, { posSystem: val.trim() || 'Checking...' })
                        }
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-600">
                      <EditableExcelCell
                        value={lead.aiEvaluation || ''}
                        onSave={(val) => handleInlineUpdate(lead, { aiEvaluation: val.trim() })}
                      />
                    </td>

                    {/* Sale Note (Ấn đúp hoặc bấm nút cây bút ✏️ để mở Timeline Note) */}
                    <td
                      onDoubleClick={() => onSelectLead?.(lead)}
                      title="Nhấp đúp hoặc bấm icon cây bút để mở Timeline Note"
                      className="px-3 py-2 border-r border-slate-200/80 text-slate-700 cursor-pointer hover:bg-sky-50/70"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate max-w-[195px] text-xs">
                          {lead.latestNote ? (
                            lead.latestNote
                          ) : (
                            <span className="text-slate-300">Chưa có ghi chú</span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectLead?.(lead);
                          }}
                          title="Mở Timeline Note"
                          className={`p-1 rounded-md transition-colors shrink-0 cursor-pointer ${isSelected
                              ? 'bg-[#071E3D] text-white'
                              : 'text-slate-400 hover:text-sky-600 hover:bg-sky-100/70'
                            }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* Call # (Số lần đã gọi + nút +1 nhanh) */}
                    <td className="px-2.5 py-2 border-r border-slate-200/80 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <EditableExcelCell
                          value={lead.callCount ?? 0}
                          type="number"
                          className="justify-center font-mono font-bold text-slate-700 w-9"
                          onSave={(val) =>
                            handleInlineUpdate(lead, {
                              callCount: Math.max(0, Number.parseInt(val || '0', 10) || 0),
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleInlineUpdate(
                              lead,
                              {
                                callCount: (lead.callCount ?? 0) + 1,
                                lastCallDate: today,
                              },
                              `Đã ghi nhận cuộc gọi lần ${(lead.callCount ?? 0) + 1} cho "${lead.restaurantName}"`
                            )
                          }
                          title="Đánh dấu +1 cuộc gọi hôm nay"
                          className="px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10px] font-extrabold cursor-pointer transition-colors"
                        >
                          +1
                        </button>
                      </div>
                    </td>

                    {/* Last Call Date */}
                    <td className="px-2 py-2 border-r border-slate-200/80 whitespace-nowrap text-slate-600">
                      <input
                        type="date"
                        max={today}
                        value={lead.lastCallDate || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          handleInlineUpdate(lead, { lastCallDate: val || null });
                        }}
                        className="w-full min-w-[125px] bg-transparent text-xs focus:outline-none cursor-pointer"
                      />
                    </td>

                    <td
                      className={`px-2 py-2 border-r border-slate-200/80 whitespace-nowrap ${isDueHighlight ? 'bg-amber-50 font-bold text-amber-900' : ''
                        }`}
                    >
                      <input
                        type="date"
                        min={today}
                        value={lead.nextCallDate || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          handleInlineUpdate(lead, { nextCallDate: val });
                        }}
                        className="w-full min-w-[125px] bg-transparent text-xs focus:outline-none cursor-pointer"
                      />
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80 font-mono text-slate-500 whitespace-nowrap">
                      {lead.createdAt ? lead.createdAt.slice(0, 10) : '--'}
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80">
                      <AdminAssignDropdown
                        currentAssignedId={lead.assignedTo}
                        currentAssignedName={lead.assignedName}
                        currentPrefix={lead.assignedPrefix}
                        salesList={salesList}
                        onSelectSales={async (targetSalesId) => {
                          try {
                            const res = await leadApi.assignLead(lead.id, targetSalesId);
                            setLeads((prev) =>
                              prev.map((l) => (l.id === lead.id ? res.lead : l))
                            );
                            toastRef.current.success(res.message || 'Đã bàn giao Lead thành công!');
                            onLeadUpdatedRef.current?.();
                          } catch (err: any) {
                            toastRef.current.error(extractApiErrorMessage(err));
                          }
                        }}
                      />
                    </td>

                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteLead(lead)}
                        title="Xóa Lead"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. CHÂN BẢNG TÓM TẮT (KHÔNG PHÂN TRANG) */}
      <div className="px-4 py-2 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600">
        <span>
          Tổng cộng: <b>{leads.length}</b> nhà hàng
        </span>
        <span className="text-[11px] text-slate-400">
          Nhấp đúp ô dữ liệu để sửa trực tiếp • Nhấp đúp hoặc bấm ✏️ ở cột Sale Note để xem Timeline
        </span>
      </div>

      {/* Modal Won & Lost */}
      {wonModalLead && (
        <WonDealModal
          isOpen={Boolean(wonModalLead)}
          lead={wonModalLead}
          onClose={() => setWonModalLead(null)}
          onConfirm={async (dealValue) => {
            await handleInlineUpdate(
              wonModalLead,
              { status: 'WON', dealValue, nextCallDate: null },
              `Đã chốt WON "${wonModalLead.restaurantName}" ($${dealValue.toLocaleString()})!`
            );
            setWonModalLead(null);
          }}
        />
      )}

      {lostModalLead && (
        <LostReasonModal
          isOpen={Boolean(lostModalLead)}
          lead={lostModalLead}
          onClose={() => setLostModalLead(null)}
          onConfirm={async (lostReason) => {
            await handleInlineUpdate(
              lostModalLead,
              { status: 'LOST', lostReason, nextCallDate: null },
              `Đã ghi nhận LOST "${lostModalLead.restaurantName}"`
            );
            setLostModalLead(null);
          }}
        />
      )}
    </div>
  );
};
