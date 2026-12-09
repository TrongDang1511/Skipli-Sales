/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/AdminLeadDataTable.tsx
 * PHÂN LOẠI: UI COMPONENT (BẢNG EXCEL SHEET QUẢN TRỊ - KHÔNG PHÂN TRANG + INLINE EDIT)
 * ==============================================================================
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LeadIdBadge } from './LeadIdBadge';
import { ReviewCell } from './ReviewCell';
import {
  Search,
  Trash2,
  RefreshCw,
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
  Pin,
  Plus,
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
import { useAuth } from '../../contexts/AuthContext';
import { LeadSheetTabs } from './LeadSheetTabs';
import { CreatedDateRangePicker } from './CreatedDateRangePicker';
import { EditableExcelCell } from './EditableExcelCell';
import { PhoneActionCell } from './PhoneActionCell';
import { formatUsPhoneNumber } from '../../utils/phone';
import { useResizableColumns } from '../../hooks/useResizableColumns';
import { usePinnedColumns } from '../../hooks/usePinnedColumns';
import { usePinnedLeads } from '../../hooks/usePinnedLeads';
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

const ADMIN_DEFAULT_PINNED_COLS = [
  'restaurantName',
  'state',
  'hotline',
  'ownerName',
  'ownerPhone',
  'status',
];

const ADMIN_DEFAULT_COL_WIDTHS: Record<string, number> = {
  select: 38,
  restaurantName: 165,
  state: 68,
  hotline: 155,
  ownerName: 115,
  ownerPhone: 155,
  status: 148,
  latestNote: 230,
  nextCallDate: 140,
  callCount: 95,
  lastCallDate: 140,
  dealOrLost: 155,
  posSystem: 125,
  address: 185,
  ownerEmail: 175,
  ownerFacebookUrl: 135,
  websiteUrl: 155,
  googleMapsUrl: 135,
  facebookUrl: 135,
  reviewCount: 120,
  aiEvaluation: 220,
  leadCustomId: 90,
  createdAt: 110,
  assignedTo: 165,
  actions: 56,
};

const ADMIN_TABLE_COLUMNS: Array<{
  key: string;
  label: string;
  pinnable?: boolean;
  center?: boolean;
  resizable?: boolean;
}> = [
  { key: 'select', label: '', center: true, resizable: false },
  { key: 'restaurantName', label: 'Business Name', pinnable: true, resizable: true },
  { key: 'state', label: 'State', pinnable: true, resizable: true },
  { key: 'hotline', label: 'Hotline', pinnable: true, resizable: true },
  { key: 'ownerName', label: 'Owner Name', pinnable: true, resizable: true },
  { key: 'ownerPhone', label: 'Owner Phone', pinnable: true, resizable: true },
  { key: 'status', label: 'Status', pinnable: true, resizable: true },
  { key: 'latestNote', label: 'Sale Note', pinnable: true, resizable: true },
  { key: 'nextCallDate', label: 'Next Call Date', pinnable: true, resizable: true },
  { key: 'callCount', label: 'Call #', center: true, resizable: true },
  { key: 'lastCallDate', label: 'Last Call Date', resizable: true },
  { key: 'dealOrLost', label: 'Deal Value / Lý do Lost', resizable: true },
  { key: 'posSystem', label: 'POS / System', resizable: true },
  { key: 'address', label: 'Address', resizable: true },
  { key: 'ownerEmail', label: 'Email', resizable: true },
  { key: 'ownerFacebookUrl', label: 'FB Chủ', resizable: true },
  { key: 'websiteUrl', label: 'Website', resizable: true },
  { key: 'googleMapsUrl', label: 'Google Listing', resizable: true },
  { key: 'facebookUrl', label: 'Facebook', resizable: true },
  { key: 'reviewCount', label: 'Review #', center: true, resizable: true },
  { key: 'aiEvaluation', label: 'AI Evaluation / Research Note', resizable: true },
  { key: 'leadCustomId', label: 'Lead ID', resizable: true },
  { key: 'createdAt', label: 'Created Date', resizable: true },
  { key: 'assignedTo', label: 'Phụ Trách', resizable: true },
  { key: 'actions', label: 'Xóa', center: true, resizable: false },
];

interface AdminLeadDataTableProps {
  onOpenImportModal?: () => void;
  onOpenCreatePanel?: () => void;
  refreshTrigger?: number;
  onLeadUpdated?: () => void;
  externalSalesFilter?: string;
  onClearExternalFilter?: () => void;
  selectedLeadId?: string | null;
  onSelectLead?: (lead: Lead) => void;
}

export const AdminLeadDataTable: React.FC<AdminLeadDataTableProps> = ({
  onOpenImportModal,
  onOpenCreatePanel,
  refreshTrigger = 0,
  onLeadUpdated,
  externalSalesFilter,
  onClearExternalFilter,
  selectedLeadId = null,
  onSelectLead,
}) => {
  const toast = useToast();
  const { user } = useAuth();
  const isAdminUser = user?.role === 'ADMIN';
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
  const [createdDateRange, setCreatedDateRange] = useState<{
    createdFrom?: string;
    createdTo?: string;
  }>({});
  const { isLeadPinned, togglePinLead } = usePinnedLeads();

  // Checkbox chọn nhiều & Bàn giao hàng loạt
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetSalesId, setBulkTargetSalesId] = useState<string>('');
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);

  // Popup Won / Lost cho Admin khi đổi trạng thái sang WON/LOST
  const [wonModalLead, setWonModalLead] = useState<Lead | null>(null);
  const [lostModalLead, setLostModalLead] = useState<Lead | null>(null);

  // Kéo giãn độ rộng cột & khóa cứng (sticky left) tùy biến theo người dùng
  const { widths, startResize, totalWidth } = useResizableColumns(
    'skipli_admin_col_widths_v1',
    ADMIN_DEFAULT_COL_WIDTHS
  );
  const { togglePin, isPinned, lastPinnedKey, getStickyLeft, getCellPinProps } = usePinnedColumns(
    'skipli_admin_pinned_cols_v1',
    ADMIN_DEFAULT_PINNED_COLS,
    ADMIN_TABLE_COLUMNS.map((c) => c.key),
    widths,
    ADMIN_DEFAULT_COL_WIDTHS,
    ['select']
  );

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
        createdFrom: createdDateRange.createdFrom,
        createdTo: createdDateRange.createdTo,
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
  }, [statusFilter, salesFilter, stateFilter, debouncedSearch, createdDateRange, today]);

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
    if (!isAdminUser) {
      toastRef.current.error('Chỉ tài khoản Admin mới được phép xuất file Excel!');
      return;
    }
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

  const pinnedLeads = leads.filter((l) => isLeadPinned(l.id));
  const unpinnedLeads = leads.filter((l) => !isLeadPinned(l.id));

  const renderLeadRow = (lead: Lead, isLastPinnedRow: boolean = false) => {
    const isChecked = selectedIds.includes(lead.id);
    const isSelected = selectedLeadId === lead.id;
    const isPinnedRow = isLeadPinned(lead.id);
    const statusCfg = LEAD_STATUS_CONFIG[lead.status];
    const isDueHighlight =
      lead.nextCallDate &&
      lead.nextCallDate <= today &&
      lead.status !== 'WON' &&
      lead.status !== 'LOST';

    const stickyBg = isSelected
      ? 'bg-sky-50'
      : isPinnedRow
        ? 'bg-amber-50'
        : 'bg-white group-hover:bg-slate-50';

    return (
      <tr
        key={lead.id}
        onClick={() => onSelectLead?.(lead)}
        className={`group transition-colors cursor-pointer font-normal ${
          isSelected
            ? 'bg-sky-50'
            : isPinnedRow
              ? 'bg-amber-50 hover:bg-amber-100/70'
              : 'hover:bg-slate-50 bg-white'
        } ${isLastPinnedRow ? 'border-b-2 border-amber-300 shadow-[0_3px_6px_-2px_rgba(15,23,42,0.14)]' : ''}`}
      >
                    <td
                      style={getCellPinProps('select', stickyBg).style}
                      className={`${getCellPinProps('select', stickyBg).pinClass} px-2 py-2 text-center overflow-hidden`}
                    >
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

                    <td
                      style={getCellPinProps('restaurantName', stickyBg).style}
                      className={`${getCellPinProps('restaurantName', stickyBg).pinClass} px-2.5 py-2 font-semibold text-slate-900 overflow-hidden`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            statusCfg?.dotColor || 'bg-slate-400'
                          }`}
                          title={statusCfg?.label || lead.status}
                        />
                        <div className="min-w-0 flex-1">
                          <EditableExcelCell
                            value={lead.restaurantName}
                            onSave={(val) => {
                              if (!val.trim()) return;
                              return handleInlineUpdate(lead, { restaurantName: val.trim() });
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinLead(lead.id);
                          }}
                          title={isPinnedRow ? 'Bỏ ghim nhà hàng' : 'Ghim nhà hàng lên đầu'}
                          className={`p-0.5 rounded shrink-0 cursor-pointer transition-opacity ${
                            isPinnedRow
                              ? 'text-amber-500 opacity-100'
                              : 'text-slate-300 opacity-0 group-hover:opacity-100 hover:text-amber-500'
                          }`}
                        >
                          <Pin className={`w-3 h-3 ${isPinnedRow ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                    </td>

                    <td
                      style={getCellPinProps('state', stickyBg).style}
                      className={`${getCellPinProps('state', stickyBg).pinClass} px-1.5 py-2 whitespace-nowrap overflow-hidden`}
                    >
                      <select
                        value={lead.state}
                        onChange={(e) => handleInlineUpdate(lead, { state: e.target.value })}
                        className="w-full bg-transparent text-xs font-semibold text-slate-700 py-1 px-1 rounded hover:bg-slate-100 focus:outline-none cursor-pointer"
                      >
                        {US_STATES.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.code}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td
                      style={getCellPinProps('hotline', stickyBg).style}
                      className={`${getCellPinProps('hotline', stickyBg).pinClass} px-2 py-2 whitespace-nowrap overflow-hidden`}
                    >
                      <PhoneActionCell
                        phone={lead.hotline}
                        variant="hotline"
                        onSave={(val) => handleInlinePhoneSave(lead, 'hotline', val)}
                        onCopied={(p) => toastRef.current.success(`Đã copy số: ${p}`)}
                      />
                    </td>

                    <td
                      style={getCellPinProps('ownerName', stickyBg).style}
                      className={`${getCellPinProps('ownerName', stickyBg).pinClass} px-2.5 py-2 text-slate-800 overflow-hidden`}
                    >
                      <EditableExcelCell
                        value={lead.ownerName || ''}
                        onSave={(val) => handleInlineUpdate(lead, { ownerName: val.trim() })}
                      />
                    </td>

                    <td
                      style={getCellPinProps('ownerPhone', stickyBg).style}
                      className={`${getCellPinProps('ownerPhone', stickyBg).pinClass} px-2 py-2 whitespace-nowrap overflow-hidden`}
                    >
                      <PhoneActionCell
                        phone={lead.ownerPhone || ''}
                        variant="owner"
                        onSave={(val) => handleInlinePhoneSave(lead, 'ownerPhone', val)}
                        onCopied={(p) => toastRef.current.success(`Đã copy SĐT chủ: ${p}`)}
                      />
                    </td>

                    <td
                      style={getCellPinProps('status', stickyBg).style}
                      className={`${getCellPinProps('status', stickyBg).pinClass} px-1.5 py-2 whitespace-nowrap overflow-hidden`}
                    >
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}
                        className={`w-full text-[11px] font-bold px-2 py-1.5 rounded-md border focus:outline-none cursor-pointer text-center ${statusCfg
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

                    {/* Sale Note (Ngay sau Status để thao tác ghi chú nhanh) */}
                    <td
                      style={getCellPinProps('latestNote', stickyBg).style}
                      onDoubleClick={() => onSelectLead?.(lead)}
                      title="Nhấp đúp hoặc bấm icon cây bút để mở Timeline Note"
                      className={`${getCellPinProps('latestNote', stickyBg).pinClass} px-3 py-2 text-slate-700 cursor-pointer hover:bg-sky-50/70`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate max-w-[185px] text-xs">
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

                    {/* Next Call Date */}
                    <td
                      style={getCellPinProps('nextCallDate', stickyBg).style}
                      className={`${getCellPinProps('nextCallDate', stickyBg).pinClass} px-2 py-2 whitespace-nowrap ${
                        isDueHighlight ? 'bg-amber-50 font-bold text-amber-900' : ''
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

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-700">
                      <EditableExcelCell
                        value={lead.posSystem || 'Checking...'}
                        onSave={(val) =>
                          handleInlineUpdate(lead, { posSystem: val.trim() || 'Checking...' })
                        }
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-700">
                      <EditableExcelCell
                        value={lead.address || ''}
                        onSave={(val) => handleInlineUpdate(lead, { address: val.trim() })}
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
                          value={lead.ownerFacebookUrl || ''}
                          className="flex-1 max-w-[100px]"
                          onSave={(val) => handleInlineUpdate(lead, { ownerFacebookUrl: val.trim() })}
                        />
                        {lead.ownerFacebookUrl && (
                          <a
                            href={lead.ownerFacebookUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1 text-indigo-600 hover:text-indigo-800 shrink-0"
                            title="Mở Facebook chủ quán"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80">
                      <div className="flex items-center gap-1">
                        <EditableExcelCell
                          value={lead.websiteUrl || ''}
                          className="flex-1 max-w-[120px]"
                          onSave={(val) => handleInlineUpdate(lead, { websiteUrl: val.trim() })}
                        />
                        {lead.websiteUrl && (
                          <a
                            href={
                              /^https?:\/\//i.test(lead.websiteUrl)
                                ? lead.websiteUrl
                                : `https://${lead.websiteUrl}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1 text-sky-600 hover:text-sky-800 shrink-0"
                            title="Mở Website nhà hàng"
                          >
                            <Globe className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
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
                            title="Mở Google Listing"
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

                    <td className="px-2 py-1.5 border-r border-slate-200/80 text-center font-mono text-slate-700">
                      <ReviewCell
                        reviewRating={lead.reviewRating}
                        reviewCount={lead.reviewCount}
                        reviewUpdatedAt={lead.reviewUpdatedAt}
                        onSave={(updates) => handleInlineUpdate(lead, updates)}
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 text-slate-600">
                      <EditableExcelCell
                        value={lead.aiEvaluation || ''}
                        onSave={(val) => handleInlineUpdate(lead, { aiEvaluation: val.trim() })}
                      />
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200/80 whitespace-nowrap">
                      <LeadIdBadge leadCustomId={lead.leadCustomId} />
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80 font-mono text-slate-500 whitespace-nowrap">
                      {lead.createdAt ? lead.createdAt.slice(0, 10) : '--'}
                    </td>

                    <td className="px-2.5 py-2 border-r border-slate-200/80">
                      <AdminAssignDropdown
                        currentAssignedId={lead.assignedTo}
                        currentAssignedName={lead.assignedName}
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
              };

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

      {/* 2. TOOLBAR BỘ LỌC & HÀNH ĐỘNG (GỌN 1 HÀNG) */}
      <div className="p-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[130px] max-w-[200px]">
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
                {s.fullName}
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

          <CreatedDateRangePicker
            createdFrom={createdDateRange.createdFrom}
            createdTo={createdDateRange.createdTo}
            onChange={setCreatedDateRange}
          />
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

          {isAdminUser && (
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-600" />
              <span>Xuất Excel</span>
            </button>
          )}

          {onOpenCreatePanel && (
            <button
              type="button"
              onClick={onOpenCreatePanel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Lead</span>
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
                  {s.fullName}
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

      {/* 3. BẢNG EXCEL SHEET ĐẦY ĐỦ CỘT (GHIM CHECKBOX + 6 CỘT TRÁI + KÉO GIÃN ĐỘ RỘNG CỘT) */}
      <div className="overflow-x-auto max-h-[calc(100vh-205px)] overflow-y-auto">
        <table
          className="table-fixed border-collapse text-left text-xs"
          style={{ width: totalWidth, minWidth: totalWidth }}
        >
          <thead className="sticky top-0 z-20">
            <tr className="bg-[#0F243E] text-white text-[11px] font-bold">
              {ADMIN_TABLE_COLUMNS.map((col) => {
                const colWidth = widths[col.key] || ADMIN_DEFAULT_COL_WIDTHS[col.key];
                const colPinned = isPinned(col.key);
                const stickyLeft = colPinned ? getStickyLeft(col.key) : undefined;
                const isLastPin = colPinned && col.key === lastPinnedKey;

                return (
                  <th
                    key={col.key}
                    style={{
                      width: colWidth,
                      minWidth: colWidth,
                      maxWidth: colWidth,
                      ...(colPinned ? { left: stickyLeft } : {}),
                    }}
                    className={`group/th relative select-none ${
                      col.key === 'select' ? 'px-2' : 'px-2.5'
                    } py-2.5 whitespace-nowrap overflow-hidden text-ellipsis ${
                      colPinned
                        ? `sticky z-30 bg-[#0F243E] ${
                            isLastPin
                              ? 'border-r border-white/20 shadow-[3px_0_6px_-2px_rgba(15,23,42,0.35)]'
                              : 'border-r border-white/10'
                          }`
                        : col.key === 'actions'
                        ? ''
                        : 'border-r border-white/10'
                    } ${col.center ? 'text-center' : ''}`}
                  >
                    {col.key === 'select' ? (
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
                    ) : (
                      <div className="flex items-center justify-between gap-1 pr-1.5">
                        <span className="truncate flex-1">{col.label}</span>
                        {col.pinnable && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePin(col.key);
                            }}
                            title={
                              colPinned
                                ? 'Bỏ khóa cứng cột này'
                                : 'Khóa cứng cột này (không cuộn ngang)'
                            }
                            className={`shrink-0 p-0.5 rounded transition-opacity cursor-pointer ${
                              colPinned
                                ? 'text-sky-300 opacity-100 hover:bg-white/10'
                                : 'text-slate-300 opacity-25 group-hover/th:opacity-90 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            <Pin className={`w-3 h-3 ${colPinned ? 'fill-sky-300/30' : ''}`} />
                          </button>
                        )}
                      </div>
                    )}

                    {col.resizable !== false && (
                      <div
                        onMouseDown={(e) => startResize(col.key, e)}
                        title="Kéo để đổi độ rộng cột"
                        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-sky-400/80 transition-colors"
                      />
                    )}
                  </th>
                );
              })}
            </tr>
            {pinnedLeads.map((lead, idx) =>
              renderLeadRow(lead, idx === pinnedLeads.length - 1)
            )}
          </thead>

          <tbody className="divide-y divide-slate-200">
            {!hasLoadedOnce && isLoading ? (
              <tr>
                <td colSpan={25} className="py-12 text-center text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-sky-500" />
                  Đang tải bảng dữ liệu...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={25} className="py-14 text-center text-slate-500">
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
              unpinnedLeads.map((lead) => renderLeadRow(lead, false))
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
