/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/LeadDataTable.tsx
 * PHÂN LOẠI: UI COMPONENT (BẢNG EXCEL SHEET - KHÔNG PHÂN TRANG + INLINE EDIT)
 * ==============================================================================
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Plus,
  Loader2,
  Globe,
  Share2,
  FileSpreadsheet,
  Download,
  Pencil,
} from 'lucide-react';
import { leadApi, extractApiErrorMessage } from '../../services/lead.api';
import {
  Lead,
  LeadStatus,
  LeadStatusFilterKey,
  LeadStatusCounts,
  LeadScheduleFilter,
  GetLeadsParams,
  LEAD_STATUS_CONFIG,
  LEAD_STATUS_FILTER_TABS,
  SCHEDULE_FILTER_OPTIONS,
  FOLLOW_UP_STATUSES,
  US_STATES,
  UpdateLeadInput,
} from '../../types/lead.types';
import { useToast } from '../../contexts/ToastContext';
import { LeadSheetTabs } from './LeadSheetTabs';
import { EditableExcelCell } from './EditableExcelCell';
import { formatUsPhoneNumber } from './QuickAddLeadModal';
import { WonDealModal } from './WonDealModal';
import { LostReasonModal } from './LostReasonModal';
import { getLocalDateString } from '@/lib/utils';
import { exportLeadsToExcel } from '../../utils/excelLeadParser';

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

const VALID_SCHEDULES: LeadScheduleFilter[] = ['ALL', 'TODAY', 'OVERDUE', 'UPCOMING', 'UNSCHEDULED'];

const parseValidStatusFilter = (raw: string | null): LeadStatusFilterKey =>
  raw && VALID_STATUS_FILTERS.includes(raw as LeadStatusFilterKey)
    ? (raw as LeadStatusFilterKey)
    : 'ALL';

const parseValidSchedule = (raw: string | null): LeadScheduleFilter =>
  raw && VALID_SCHEDULES.includes(raw as LeadScheduleFilter) ? (raw as LeadScheduleFilter) : 'ALL';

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

interface LeadDataTableProps {
  onOpenAddModal?: () => void;
  onOpenImportModal?: () => void;
  refreshTrigger?: number;
  onLeadUpdated?: () => void;
  selectedLeadId?: string | null;
  onSelectLead?: (lead: Lead) => void;
  onLeadsLoaded?: (leads: Lead[]) => void;
}

export const LeadDataTable: React.FC<LeadDataTableProps> = ({
  onOpenAddModal,
  onOpenImportModal,
  refreshTrigger = 0,
  onLeadUpdated,
  selectedLeadId = null,
  onSelectLead,
  onLeadsLoaded,
}) => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getLocalDateString();

  // Dùng Ref cho callbacks để tránh re-fetch lặp vô tận (gây giật & loading hoài)
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const onLeadsLoadedRef = useRef(onLeadsLoaded);
  onLeadsLoadedRef.current = onLeadsLoaded;
  const onLeadUpdatedRef = useRef(onLeadUpdated);
  onLeadUpdatedRef.current = onLeadUpdated;

  // State danh sách (Không phân trang)
  const [leads, setLeads] = useState<Lead[]>([]);
  const [statusCounts, setStatusCounts] = useState<LeadStatusCounts>(EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // State bộ lọc
  const [activeStatus, setActiveStatus] = useState<LeadStatusFilterKey>(() =>
    parseValidStatusFilter(searchParams.get('status'))
  );
  const [scheduleFilter, setScheduleFilter] = useState<LeadScheduleFilter>(() =>
    parseValidSchedule(searchParams.get('schedule'))
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('');

  // Copy 1-click
  const [copiedPhoneKey, setCopiedPhoneKey] = useState<string | null>(null);

  // Popup Won / Lost
  const [wonModalLead, setWonModalLead] = useState<Lead | null>(null);
  const [lostModalLead, setLostModalLead] = useState<Lead | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Đồng bộ URL Params nhẹ nhàng không trigger re-fetch
  useEffect(() => {
    const nextParams = new URLSearchParams(window.location.search);
    if (activeStatus === 'ALL') nextParams.delete('status');
    else nextParams.set('status', activeStatus);

    if (scheduleFilter === 'ALL') nextParams.delete('schedule');
    else nextParams.set('schedule', scheduleFilter);

    const currentQuery = window.location.search.replace(/^\?/, '');
    if (nextParams.toString() !== currentQuery) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [activeStatus, scheduleFilter, setSearchParams]);

  const fetchLeads = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: GetLeadsParams = {
        page: 1,
        limit: 1000,
        todayDate: today,
      };
      if (activeStatus !== 'ALL') params.status = activeStatus;
      if (scheduleFilter !== 'ALL') params.schedule = scheduleFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      if (stateFilter) params.state = stateFilter;

      const res = await leadApi.getLeads(params);
      const loadedItems = res.items || [];
      setLeads(loadedItems);
      if (res.statusCounts) {
        setStatusCounts(res.statusCounts);
      }
      setHasLoadedOnce(true);
      onLeadsLoadedRef.current?.(loadedItems);
    } catch (err: any) {
      toastRef.current.error(extractApiErrorMessage(err));
      setHasLoadedOnce(true);
    } finally {
      setIsLoading(false);
    }
  }, [activeStatus, scheduleFilter, debouncedSearch, stateFilter, today]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads, refreshTrigger]);

  // Optimistic Inline Save (không reload cả bảng, không giật UI)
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
      // Nếu đang lọc theo 1 status cụ thể mà lead vừa đổi sang status khác -> rút khỏi tab hiện tại
      if (isStatusChanged && activeStatus !== 'ALL' && updates.status !== activeStatus) {
        return prev.filter((item) => item.id !== lead.id);
      }
      // Nếu đổi status trong tab ALL -> đưa lên ĐẦU BẢNG ngay lập tức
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
        if (isStatusChanged && activeStatus !== 'ALL' && savedLead.status !== activeStatus) {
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

  const handleCopyPhone = (e: React.MouseEvent, rawPhone: string, key: string) => {
    e.stopPropagation();
    if (!rawPhone) return;
    navigator.clipboard.writeText(rawPhone);
    setCopiedPhoneKey(key);
    toastRef.current.success(`Đã copy số: ${rawPhone}`);
    setTimeout(() => setCopiedPhoneKey(null), 1500);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      exportLeadsToExcel(leads, 'Skipli_Sales_Leads');
      toastRef.current.success('Đã xuất file Excel thành công!');
    } catch (err: any) {
      toastRef.current.error(extractApiErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  const activeStatusLabel =
    LEAD_STATUS_FILTER_TABS.find((t) => t.key === activeStatus)?.label || activeStatus;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* 1. THANH LỌC 7 TRẠNG THÁI KIỂU GIẤY NOTE */}
      <LeadSheetTabs
        activeStatus={activeStatus}
        counts={statusCounts}
        onChangeStatus={(st) => {
          setActiveStatus(st);
        }}
      />

      {/* 2. TOOLBAR TÌM KIẾM, BỘ LỌC & HÀNH ĐỘNG */}
      <div className="p-3 border-b border-slate-200 bg-white flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[210px] max-w-xs">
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

          <select
            value={scheduleFilter}
            onChange={(e) => setScheduleFilter(e.target.value as LeadScheduleFilter)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500"
          >
            {SCHEDULE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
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

      {/* 3. BẢNG EXCEL SHEET ĐẦY ĐỦ CỘT (KHÔNG BỊ CO CỤC, KHÔNG PHÂN TRANG) */}
      <div className="overflow-x-auto max-h-[calc(100vh-250px)] overflow-y-auto">
        <table className="w-full border-collapse text-left text-xs min-w-[2760px]">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#0F243E] text-white text-[11px] font-bold">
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
              <th className="px-2 py-2.5 text-center min-w-[56px] whitespace-nowrap">Xóa</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {!hasLoadedOnce && isLoading ? (
              <tr>
                <td colSpan={20} className="py-12 text-center text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-sky-500" />
                  Đang tải bảng dữ liệu...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={20} className="py-14 text-center text-slate-500">
                  <div className="font-semibold text-sm text-slate-700">
                    {activeStatus === 'ALL'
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
                    {/* 1. Lead ID */}
                    <td className="px-3 py-2 border-r border-slate-200/80 font-mono font-bold text-slate-700 whitespace-nowrap">
                      {lead.leadCustomId}
                    </td>

                    {/* 2. Business Name */}
                    <td className="px-3 py-2 border-r border-slate-200/80 font-semibold text-slate-900">
                      <EditableExcelCell
                        value={lead.restaurantName}
                        onSave={(val) => {
                          if (!val.trim()) return;
                          return handleInlineUpdate(lead, { restaurantName: val.trim() });
                        }}
                      />
                    </td>

                    {/* 3. State */}
                    <td className="px-2 py-2 border-r border-slate-200/80 whitespace-nowrap">
                      <select
                        value={lead.state}
                        onChange={(e) => handleInlineUpdate(lead, { state: e.target.value })}
                        className="w-full min-w-[70px] bg-transparent text-xs font-semibold text-slate-700 py-1 px-1.5 rounded hover:bg-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
                      >
                        {US_STATES.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.code}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* 4. Status */}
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

                    {/* 4.1 Deal Value (WON) / Lý do Lost (LOST) */}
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

                    {/* 5. Hotline */}
                    <td className="px-3 py-2 border-r border-slate-200/80 whitespace-nowrap">
                      <div className="flex items-center justify-between gap-1.5">
                        <EditableExcelCell
                          value={lead.hotline}
                          type="phone"
                          className="flex-1 text-sky-700 font-medium"
                          onSave={(val) => handleInlinePhoneSave(lead, 'hotline', val)}
                        />
                        {lead.hotline && (
                          <button
                            type="button"
                            onClick={(e) => handleCopyPhone(e, lead.hotline, `hot-${lead.id}`)}
                            className="p-1 text-slate-400 hover:text-sky-600 shrink-0 cursor-pointer"
                            title="Copy SĐT"
                          >
                            {copiedPhoneKey === `hot-${lead.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* 6. Owner Name */}
                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-800">
                      <EditableExcelCell
                        value={lead.ownerName || ''}
                        onSave={(val) => handleInlineUpdate(lead, { ownerName: val.trim() })}
                      />
                    </td>

                    {/* 7. Owner Phone */}
                    <td className="px-3 py-2 border-r border-slate-200/80 whitespace-nowrap">
                      <div className="flex items-center justify-between gap-1.5">
                        <EditableExcelCell
                          value={lead.ownerPhone || ''}
                          type="phone"
                          className="flex-1 text-sky-700 font-medium"
                          onSave={(val) => handleInlinePhoneSave(lead, 'ownerPhone', val)}
                        />
                        {lead.ownerPhone && (
                          <button
                            type="button"
                            onClick={(e) => handleCopyPhone(e, lead.ownerPhone, `own-${lead.id}`)}
                            className="p-1 text-slate-400 hover:text-sky-600 shrink-0 cursor-pointer"
                            title="Copy SĐT chủ"
                          >
                            {copiedPhoneKey === `own-${lead.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* 8. Email */}
                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-700">
                      <EditableExcelCell
                        value={lead.ownerEmail || ''}
                        type="email"
                        onSave={(val) => handleInlineUpdate(lead, { ownerEmail: val.trim() })}
                      />
                    </td>

                    {/* 9. Google Maps */}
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

                    {/* 10. Facebook */}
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

                    {/* 11. Review # */}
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

                    {/* 12. POS / System */}
                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-700">
                      <EditableExcelCell
                        value={lead.posSystem || 'Checking...'}
                        onSave={(val) =>
                          handleInlineUpdate(lead, { posSystem: val.trim() || 'Checking...' })
                        }
                      />
                    </td>

                    {/* 13. AI Evaluation / Research Note */}
                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-600">
                      <EditableExcelCell
                        value={lead.aiEvaluation || ''}
                        onSave={(val) => handleInlineUpdate(lead, { aiEvaluation: val.trim() })}
                      />
                    </td>

                    {/* 14. Sale Note (Ấn đúp hoặc bấm nút cây bút ✏️ để mở Timeline Note) */}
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

                    {/* 14.1 Call # (Số lần đã gọi + nút +1 nhanh) */}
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

                    {/* 14.2 Last Call Date (Ngày gọi gần nhất) */}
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

                    {/* 15. Next Call Date */}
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

                    {/* 16. Created Date */}
                    <td className="px-2.5 py-2 border-r border-slate-200/80 font-mono text-slate-500 whitespace-nowrap">
                      {lead.createdAt ? lead.createdAt.slice(0, 10) : '--'}
                    </td>

                    {/* 17. Nút Xóa */}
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
