/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/LeadPowerWorkspace.tsx
 * PHÂN LOẠI: UI COMPONENT (PANEL CHI TIẾT & TIMELINE GHI CHÚ BÊN PHẢI - HÌNH 2)
 * VAI TRÒ: Xem & sửa inline Contact/Info, Website, Owner, Next Follow-up và Timeline Note
 * ==============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  Mail,
  Copy,
  Check,
  X,
  Send,
  Calendar,
  MapPin,
  Globe,
  Share2,
  Loader2,
  MessageSquare,
  User,
  FileText,
  ExternalLink,
  DollarSign,
  Phone,
  PhoneCall,
  ChevronUp,
  ChevronDown,
  Facebook,
  Pin,
  Plus,
} from 'lucide-react';
import { LandlinePhoneIcon } from './PhoneActionCell';
import { EditableExcelCell } from './EditableExcelCell';
import { ReviewCell } from './ReviewCell';
import { LeadIdBadge } from './LeadIdBadge';
import { PosSystemPicker, OoDeliveryMultiPicker } from './LeadSystemPickers';
import { usePinnedLeads } from '../../hooks/usePinnedLeads';
import {
  Lead,
  LeadNote,
  LeadStatus,
  CallResultType,
  UpdateLeadInput,
  AdditionalOwner,
  CALL_RESULT_CONFIG,
  LEAD_STATUS_CONFIG,
  US_STATES,
} from '../../types/lead.types';
import { leadApi, extractApiErrorMessage } from '../../services/lead.api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatUsPhoneNumber } from '../../utils/phone';
import { getInitials } from '../../utils/string';
import { cn, getLocalDateString } from '@/lib/utils';

interface LeadPowerWorkspaceProps {
  lead: Lead;
  onClose?: () => void;
  onLeadSynced: (updatedLead: Lead) => void;
  variant?: 'panel' | 'drawer';
}

const ALL_STATUS_OPTIONS: LeadStatus[] = [
  'NEW',
  'CALLING',
  'LOW_INTERESTED',
  'HIGH_INTERESTED',
  'HOT_LEAD',
  'WON',
  'LOST',
];

function normalizeHref(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
}

export const LeadPowerWorkspace: React.FC<LeadPowerWorkspaceProps> = ({
  lead,
  onClose,
  onLeadSynced,
  variant = 'panel',
}) => {
  const { user } = useAuth();
  const toast = useToast();

  const [notes, setNotes] = useState<LeadNote[]>([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<'hotline' | 'owner' | 'email' | null>(null);

  // Form ghi chú nhanh
  const [callResult, setCallResult] = useState<CallResultType>('NOTE_ONLY');
  const [content, setContent] = useState('');
  const [nextCallDate, setNextCallDate] = useState(lead.nextCallDate || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingField, setIsUpdatingField] = useState(false);

  const timelineListRef = useRef<HTMLDivElement | null>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);
  const callResultMenuRef = useRef<HTMLDivElement | null>(null);
  const nextCallInputRef = useRef<HTMLInputElement | null>(null);
  const iconClickTimerRef = useRef<number | null>(null);
  const quickLinkInputRef = useRef<HTMLInputElement | null>(null);
  const [isContactCollapsed, setIsContactCollapsed] = useState(false);
  const [isExtraInfoOpen, setIsExtraInfoOpen] = useState(false);
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [isCallResultMenuOpen, setIsCallResultMenuOpen] = useState(false);
  const [editingQuickField, setEditingQuickField] = useState<
    'ownerFacebookUrl' | 'websiteUrl' | 'ownerEmail' | 'facebookUrl' | null
  >(null);
  const [editingQuickValue, setEditingQuickValue] = useState('');
  const { isLeadPinned, togglePinLead } = usePinnedLeads();
  const isPinned = isLeadPinned(lead.id);
  const extraOwners = lead.additionalOwners || [];
  const today = getLocalDateString();

  const handleExtraOwnersSave = (nextOwners: AdditionalOwner[]) => {
    return handleFieldUpdate({ additionalOwners: nextOwners });
  };

  useEffect(() => {
    setEditingQuickField(null);
    setEditingQuickValue('');
  }, [lead.id]);

  useEffect(() => {
    if (editingQuickField) {
      setTimeout(() => quickLinkInputRef.current?.focus(), 30);
    }
  }, [editingQuickField]);

  const openQuickFieldEditor = (
    field: 'ownerFacebookUrl' | 'websiteUrl' | 'ownerEmail' | 'facebookUrl',
    currentVal?: string
  ) => {
    setEditingQuickField(field);
    setEditingQuickValue(currentVal || '');
  };

  const saveQuickFieldEditor = async () => {
    if (!editingQuickField) return;
    const field = editingQuickField;
    const trimmed = editingQuickValue.trim();
    setEditingQuickField(null);
    await handleFieldUpdate({ [field]: trimmed });
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setIsStatusMenuOpen(false);
      }
      if (callResultMenuRef.current && !callResultMenuRef.current.contains(e.target as Node)) {
        setIsCallResultMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Tải Timeline và đồng bộ state mỗi khi đổi Lead được chọn
  useEffect(() => {
    let isMounted = true;
    setNextCallDate(lead.nextCallDate || '');
    setContent('');
    setIsLoadingNotes(true);

    leadApi
      .getLeadNotes(lead.id)
      .then((data) => {
        if (isMounted) setNotes(data);
      })
      .catch((err) => {
        if (isMounted) toast.error(extractApiErrorMessage(err, 'Không tải được Timeline Note!'));
      })
      .finally(() => {
        if (isMounted) setIsLoadingNotes(false);
      });

    return () => {
      isMounted = false;
    };
  }, [lead.id]);

  // Tự động cuộn bên trong danh sách Timeline (KHÔNG dùng scrollIntoView để tránh cuộn cả trang ngoài)
  useEffect(() => {
    if (notes.length > 0 && timelineListRef.current) {
      timelineListRef.current.scrollTop = timelineListRef.current.scrollHeight;
    }
  }, [notes.length]);

  const handleCopyText = (target: 'hotline' | 'owner' | 'email', text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedTarget(target);
    toast.success(`Đã copy ${label}: ${text}`);
    setTimeout(() => setCopiedTarget(null), 1500);
  };

  // Cập nhật trường thông tin trực tiếp qua API và đồng bộ bảng trái
  const handleFieldUpdate = async (updates: UpdateLeadInput, successMsg?: string) => {
    setIsUpdatingField(true);
    try {
      const res = await leadApi.updateLead(lead.id, updates);
      onLeadSynced(res.lead);
      if (successMsg) toast.success(successMsg);
    } catch (err: any) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setIsUpdatingField(false);
    }
  };

  const handlePhoneUpdate = async (field: 'hotline' | 'ownerPhone', rawVal: string) => {
    const trimmed = rawVal.trim();
    if (field === 'ownerPhone' && trimmed === '') {
      await handleFieldUpdate({ ownerPhone: '' });
      return;
    }
    const digits = trimmed.replace(/\D/g, '');
    const cleanDigits = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
    if (cleanDigits.length < 10) {
      toast.warning(
        `${field === 'hotline' ? 'Hotline' : 'SĐT chủ quán'} phải đủ 10 chữ số Mỹ!`
      );
      return;
    }
    await handleFieldUpdate({ [field]: formatUsPhoneNumber(cleanDigits) });
  };

  const handleStatusQuickChange = async (newStatus: LeadStatus) => {
    if (newStatus === lead.status) return;
    await handleFieldUpdate(
      {
        status: newStatus,
        ...(newStatus === 'WON' || newStatus === 'LOST' ? { nextCallDate: null } : {}),
      },
      `Đã chuyển sang ${LEAD_STATUS_CONFIG[newStatus]?.label || newStatus}`
    );
  };

  // Gửi ghi chú với Optimistic UI
  const handleSendNote = async () => {
    const trimmed = content.trim();
    if (!trimmed || isSubmitting) return;

    const optimisticId = `tmp_${Date.now()}`;
    const optimisticNote: LeadNote = {
      id: optimisticId,
      leadId: lead.id,
      authorId: user?.id || '',
      authorName: user?.fullName || 'Tôi',
      callResult,
      content: trimmed,
      nextCallDate: nextCallDate || null,
      createdAt: new Date().toISOString(),
    };

    setNotes((prev) => [...prev, optimisticNote]);
    setContent('');
    setIsSubmitting(true);

    try {
      const res = await leadApi.createLeadNote(lead.id, {
        callResult,
        content: trimmed,
        nextCallDate: nextCallDate || null,
      });

      setNotes((prev) => prev.map((n) => (n.id === optimisticId ? res.note : n)));
      onLeadSynced(res.updatedLead);
      toast.success('Đã lưu note vào Timeline!');
    } catch (err: any) {
      setNotes((prev) => prev.filter((n) => n.id !== optimisticId));
      setContent(trimmed);
      toast.error(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusConf = LEAD_STATUS_CONFIG[lead.status] || LEAD_STATUS_CONFIG.NEW;

  return (
    <div
      className={cn(
        'flex flex-col bg-white overflow-hidden',
        variant === 'panel'
          ? 'h-full rounded-2xl border border-slate-200/80 shadow-xs'
          : 'h-full'
      )}
    >
      {/* 1. HEADER TINH GỌN: TÊN QUÁN + STATUS PILL + STATE + PIN + HOTLINE / OWNER PHONE / GOOGLE LISTING */}
      <div className="px-3 py-2 border-b border-slate-100 space-y-1.5 shrink-0 bg-white">
        <div className="flex items-center justify-between gap-1.5">
          <div className="min-w-0 flex-1 flex items-center gap-1.5">
            <div className="text-[15px] font-black text-slate-900 leading-tight min-w-0 truncate">
              <EditableExcelCell
                value={lead.restaurantName}
                onSave={(val) => {
                  if (!val.trim()) return;
                  return handleFieldUpdate({ restaurantName: val.trim() });
                }}
              />
            </div>

            {/* Pill Status có màu + tên + mũi tên xổ xuống (menu có chấm màu trước, tick sau) */}
            <div ref={statusMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsStatusMenuOpen((prev) => !prev)}
                title="Đổi trạng thái Lead"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer transition-colors ${statusConf.bgClass} ${statusConf.textClass} ${statusConf.borderClass}`}
              >
                <span className="max-w-[115px] truncate">{statusConf.label}</span>
                <ChevronDown className="w-3 h-3 shrink-0 opacity-85" />
              </button>

              {isStatusMenuOpen && (
                <div className="absolute left-0 mt-1 z-50 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1">
                  {ALL_STATUS_OPTIONS.map((st) => {
                    const cfg = LEAD_STATUS_CONFIG[st];
                    const isCurrent = lead.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setIsStatusMenuOpen(false);
                          handleStatusQuickChange(st);
                        }}
                        className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isCurrent ? 'bg-slate-100 font-bold text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg.dotColor}`} />
                          <span className="truncate">{cfg.label}</span>
                        </span>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* State dropdown kế bên Status */}
            <select
              value={lead.state}
              onChange={(e) => handleFieldUpdate({ state: e.target.value })}
              title="State"
              className="px-1.5 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500 shrink-0"
            >
              {US_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const pinnedNow = togglePinLead(lead.id);
                toast.success(
                  pinnedNow
                    ? `Đã ghim "${lead.restaurantName}" lên đầu danh sách`
                    : `Đã bỏ ghim "${lead.restaurantName}"`
                );
              }}
              title={isPinned ? 'Bỏ ghim nhà hàng này' : 'Ghim nhà hàng ưu tiên lên đầu'}
              className={`p-1 rounded-lg cursor-pointer transition-colors ${
                isPinned
                  ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                  : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'
              }`}
            >
              <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setIsContactCollapsed((prev) => !prev)}
              title={isContactCollapsed ? 'Mở thông tin Lead' : 'Thu gọn thông tin Lead để xem nhiều Note hơn'}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {isContactCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Đóng"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Hàng 2: Hotline + Owner Phone + Google Listing gọn trên 1 hàng */}
        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() =>
              handleCopyText('hotline', lead.hotline || lead.cleanPhone, 'Hotline')
            }
            title="Hotline (Click để copy)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-mono font-bold shadow-2xs cursor-pointer transition-colors whitespace-nowrap"
          >
            <LandlinePhoneIcon className="w-3 h-3 text-blue-100 shrink-0" />
            <span>{lead.hotline || lead.cleanPhone}</span>
            {copiedTarget === 'hotline' ? (
              <Check className="w-3 h-3 text-emerald-300 shrink-0" />
            ) : (
              <Copy className="w-3 h-3 text-blue-200 shrink-0" />
            )}
          </button>

          {lead.ownerPhone ? (
            <button
              type="button"
              onClick={() => handleCopyText('owner', lead.ownerPhone!, 'Owner Phone')}
              title="Owner Phone (Click để copy)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-[11px] font-mono font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{lead.ownerPhone}</span>
              {copiedTarget === 'owner' ? (
                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
              ) : (
                <Copy className="w-3 h-3 text-slate-400 shrink-0" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsContactCollapsed(false)}
              title="Chưa có Owner Phone"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-dashed border-slate-200 text-[11px] text-slate-400 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3 h-3 shrink-0" />
              <span>Owner Phone</span>
            </button>
          )}

          {lead.googleMapsUrl ? (
            <a
              href={normalizeHref(lead.googleMapsUrl)}
              target="_blank"
              rel="noreferrer"
              title={`Open Google Listing: ${lead.googleMapsUrl}`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-300 text-sky-700 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3 h-3 text-sky-600 shrink-0" />
              <span>Google Listing</span>
              <ExternalLink className="w-2.5 h-2.5 text-sky-500 shrink-0" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsContactCollapsed(false);
                setIsExtraInfoOpen(true);
              }}
              title="Chưa có link Google Listing (Bấm để thêm trong Thông tin phụ)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-400 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span>Google Listing</span>
            </button>
          )}

          {isUpdatingField && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500 ml-auto shrink-0" />
          )}
        </div>
      </div>

      {/* VÙNG GIỮA: THÔNG TIN CHÍNH TINH GỌN + DROPDOWN THÔNG TIN PHỤ + DANH SÁCH NOTE */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {!isContactCollapsed && (
          <div className="px-3.5 py-2 space-y-2 shrink-0 overflow-y-auto max-h-[38%] border-b border-slate-200/80 bg-white">
            {/* Hàng 3: Owner Name (trái) + Owner Phone (phải) */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-slate-400 mb-0.5">Owner</div>
                <div className="flex items-center gap-1 font-semibold text-slate-800">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <EditableExcelCell
                      value={lead.ownerName || ''}
                      placeholder="Owner name..."
                      onSave={(val) => handleFieldUpdate({ ownerName: val.trim() })}
                    />
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <div className="text-[10px] font-bold text-slate-400 mb-0.5">Owner Phone</div>
                <div className="flex items-center gap-1 font-mono font-semibold text-slate-800">
                  <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <EditableExcelCell
                      value={lead.ownerPhone || ''}
                      type="phone"
                      placeholder="Owner phone..."
                      onSave={(val) => handlePhoneUpdate('ownerPhone', val)}
                    />
                  </div>
                  {lead.ownerPhone && (
                    <button
                      type="button"
                      onClick={() => handleCopyText('owner', lead.ownerPhone!, 'Owner Phone')}
                      className="text-slate-300 hover:text-sky-600 cursor-pointer shrink-0"
                      title="Copy Owner Phone"
                    >
                      {copiedTarget === 'owner' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Hàng 4: OO / Delivery (trái) + POS (phải) */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-slate-400 mb-0.5">OO / Delivery</div>
                <OoDeliveryMultiPicker
                  compact
                  value={lead.onlineOrdering || []}
                  onChange={(vals) => handleFieldUpdate({ onlineOrdering: vals })}
                />
              </div>

              <div className="min-w-0">
                <div className="text-[10px] font-bold text-slate-400 mb-0.5">POS</div>
                <PosSystemPicker
                  compact
                  value={lead.posSystem || 'Checking...'}
                  onChange={(val) => handleFieldUpdate({ posSystem: val.trim() || 'Checking...' })}
                />
              </div>
            </div>

            {/* Hàng 5: 4 Icon liên kết (Click thêm khi trống / Double-click để sửa) + Thông tin phụ */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {/* Icon 1: Owner Facebook */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!lead.ownerFacebookUrl) {
                        openQuickFieldEditor('ownerFacebookUrl', '');
                        return;
                      }
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      iconClickTimerRef.current = window.setTimeout(() => {
                        window.open(normalizeHref(lead.ownerFacebookUrl), '_blank', 'noreferrer');
                      }, 210);
                    }}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      openQuickFieldEditor('ownerFacebookUrl', lead.ownerFacebookUrl);
                    }}
                    title={
                      lead.ownerFacebookUrl
                        ? `Owner FB: ${lead.ownerFacebookUrl} (Click mở • Double-click sửa)`
                        : 'Click để thêm Owner Facebook'
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      lead.ownerFacebookUrl
                        ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border-indigo-200/70'
                        : 'bg-slate-50 text-slate-300 hover:text-slate-500 border-slate-200/70'
                    }`}
                  >
                    <Facebook className="w-3.5 h-3.5" />
                  </button>

                  {/* Icon 2: Website */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!lead.websiteUrl) {
                        openQuickFieldEditor('websiteUrl', '');
                        return;
                      }
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      iconClickTimerRef.current = window.setTimeout(() => {
                        window.open(normalizeHref(lead.websiteUrl), '_blank', 'noreferrer');
                      }, 210);
                    }}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      openQuickFieldEditor('websiteUrl', lead.websiteUrl);
                    }}
                    title={
                      lead.websiteUrl
                        ? `Website: ${lead.websiteUrl} (Click mở • Double-click sửa)`
                        : 'Click để thêm Website'
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      lead.websiteUrl
                        ? 'bg-sky-50 text-sky-600 hover:bg-sky-100 border-sky-200/70'
                        : 'bg-slate-50 text-slate-300 hover:text-slate-500 border-slate-200/70'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                  </button>

                  {/* Icon 3: Email */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!lead.ownerEmail) {
                        openQuickFieldEditor('ownerEmail', '');
                        return;
                      }
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      iconClickTimerRef.current = window.setTimeout(() => {
                        handleCopyText('email', lead.ownerEmail!, 'Email');
                      }, 210);
                    }}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      openQuickFieldEditor('ownerEmail', lead.ownerEmail);
                    }}
                    title={
                      lead.ownerEmail
                        ? `Email: ${lead.ownerEmail} (Click copy • Double-click sửa)`
                        : 'Click để thêm Email'
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      lead.ownerEmail
                        ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200/70'
                        : 'bg-slate-50 text-slate-300 hover:text-slate-500 border-slate-200/70'
                    }`}
                  >
                    {copiedTarget === 'email' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Mail className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {/* Icon 4: Fanpage nhà hàng */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!lead.facebookUrl) {
                        openQuickFieldEditor('facebookUrl', '');
                        return;
                      }
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      iconClickTimerRef.current = window.setTimeout(() => {
                        window.open(normalizeHref(lead.facebookUrl), '_blank', 'noreferrer');
                      }, 210);
                    }}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      if (iconClickTimerRef.current) clearTimeout(iconClickTimerRef.current);
                      openQuickFieldEditor('facebookUrl', lead.facebookUrl);
                    }}
                    title={
                      lead.facebookUrl
                        ? `Fanpage: ${lead.facebookUrl} (Click mở • Double-click sửa)`
                        : 'Click để thêm Fanpage nhà hàng'
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      lead.facebookUrl
                        ? 'bg-blue-50 text-blue-600 hover:bg-blue-100 border-blue-200/70'
                        : 'bg-slate-50 text-slate-300 hover:text-slate-500 border-slate-200/70'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Dropdown chứa toàn bộ các trường phụ */}
                <button
                  type="button"
                  onClick={() => setIsExtraInfoOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-[11px] font-semibold text-slate-600 cursor-pointer transition-colors"
                >
                  <span>Thông tin phụ</span>
                  {extraOwners.length > 0 && (
                    <span className="px-1.5 py-0 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                      +{extraOwners.length} Owner
                    </span>
                  )}
                  {isExtraInfoOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Ô nhập/sửa link nhanh hiện ngay dưới 4 icon khi Click (trống) hoặc Double-click */}
              {editingQuickField && (
                <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-50 border border-blue-200">
                  <input
                    ref={quickLinkInputRef}
                    type={editingQuickField === 'ownerEmail' ? 'email' : 'text'}
                    value={editingQuickValue}
                    onChange={(e) => setEditingQuickValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        saveQuickFieldEditor();
                      } else if (e.key === 'Escape') {
                        setEditingQuickField(null);
                      }
                    }}
                    placeholder={
                      editingQuickField === 'websiteUrl'
                        ? 'Nhập link Website (VD: https://...)'
                        : editingQuickField === 'ownerEmail'
                          ? 'Nhập Email...'
                          : editingQuickField === 'ownerFacebookUrl'
                            ? 'Nhập link Facebook Owner...'
                            : 'Nhập link Fanpage nhà hàng...'
                    }
                    className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={saveQuickFieldEditor}
                    className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Lưu
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingQuickField(null)}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer shrink-0"
                    title="Đóng"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Khối Dropdown Thông tin phụ (xổ ra mới xem & sửa) */}
            {isExtraInfoOpen && (
              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Hotline</span>
                    <div className="min-w-0 font-mono font-semibold text-sky-700">
                      <EditableExcelCell
                        value={lead.hotline || ''}
                        type="phone"
                        onSave={(val) => handlePhoneUpdate('hotline', val)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Mã / State</span>
                    <div className="flex items-center gap-1.5">
                      <LeadIdBadge leadCustomId={lead.leadCustomId} />
                      <span className="font-bold text-slate-700">{lead.state}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Email</span>
                    <div className="min-w-0 flex-1 text-right">
                      <EditableExcelCell
                        value={lead.ownerEmail || ''}
                        type="email"
                        placeholder="Thêm email..."
                        onSave={(val) => handleFieldUpdate({ ownerEmail: val.trim() })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Rating</span>
                    <ReviewCell
                      reviewRating={lead.reviewRating}
                      reviewCount={lead.reviewCount}
                      reviewUpdatedAt={lead.reviewUpdatedAt}
                      onSave={(updates) => handleFieldUpdate(updates)}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Website</span>
                    <div className="min-w-0 flex-1">
                      <EditableExcelCell
                        value={lead.websiteUrl || ''}
                        type="url"
                        placeholder="Thêm website..."
                        onSave={(val) => handleFieldUpdate({ websiteUrl: val.trim() })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Google Listing</span>
                    <div className="min-w-0 flex-1">
                      <EditableExcelCell
                        value={lead.googleMapsUrl || ''}
                        type="url"
                        placeholder="Link Google Listing..."
                        onSave={(val) => handleFieldUpdate({ googleMapsUrl: val.trim() })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">FB Quán</span>
                    <div className="min-w-0 flex-1">
                      <EditableExcelCell
                        value={lead.facebookUrl || ''}
                        type="url"
                        placeholder="Link Fanpage..."
                        onSave={(val) => handleFieldUpdate({ facebookUrl: val.trim() })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-slate-400 shrink-0">Owner FB</span>
                    <div className="min-w-0 flex-1">
                      <EditableExcelCell
                        value={lead.ownerFacebookUrl || ''}
                        type="url"
                        placeholder="Owner Facebook URL..."
                        onSave={(val) => handleFieldUpdate({ ownerFacebookUrl: val.trim() })}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Next Follow-up:</span>
                    <input
                      type="date"
                      min={today}
                      value={lead.nextCallDate || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) handleFieldUpdate({ nextCallDate: val }, `Đã đặt lịch gọi ${val}`);
                      }}
                      className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[11px] font-mono text-slate-800"
                    />
                  </div>
                  <span className="text-slate-500 font-semibold">Đã gọi: {lead.callCount || 0}</span>
                </div>

                {(lead.status === 'WON' || lead.status === 'LOST') && (
                  <div className="flex items-center justify-between gap-2 text-slate-700">
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <DollarSign className="w-3 h-3" /> Deal / Lost:
                    </span>
                    <span className="font-mono font-semibold">
                      {lead.status === 'WON'
                        ? `$${(lead.dealValue || 0).toLocaleString('en-US')}`
                        : lead.lostReason || 'LOST'}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 text-slate-600">
                  <span className="inline-flex items-center gap-1 min-w-0 flex-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <EditableExcelCell
                      value={lead.address || ''}
                      placeholder="Thêm địa chỉ..."
                      onSave={(val) => handleFieldUpdate({ address: val.trim() })}
                    />
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 shrink-0">
                    <Calendar className="w-3 h-3" />
                    {lead.createdAt ? lead.createdAt.slice(0, 10) : '--'}
                  </span>
                </div>

                {/* Danh sách Owner 2, 3, 4, 5... */}
                <div className="pt-1.5 border-t border-slate-200/70 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                      Other Owners ({extraOwners.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleExtraOwnersSave([
                          ...extraOwners,
                          {
                            name: `Owner ${extraOwners.length + 2}`,
                            phone: '',
                            email: '',
                            facebookUrl: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Owner</span>
                    </button>
                  </div>

                  {extraOwners.length === 0 ? (
                    <div className="text-[11px] text-slate-400 italic">
                      Chưa có thêm Owner nào
                    </div>
                  ) : (
                    extraOwners.map((owner, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-white border border-slate-200/80 space-y-1 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1 font-semibold text-slate-800">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600 shrink-0">
                              Owner {idx + 2}
                            </span>
                            <EditableExcelCell
                              value={owner.name || ''}
                              placeholder="Owner name..."
                              onSave={(val) => {
                                const next = extraOwners.map((o, i) =>
                                  i === idx ? { ...o, name: val.trim() } : o
                                );
                                return handleExtraOwnersSave(next);
                              }}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const next = extraOwners.filter((_, i) => i !== idx);
                              handleExtraOwnersSave(next);
                            }}
                            title={`Xóa Owner ${idx + 2}`}
                            className="text-slate-300 hover:text-rose-600 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex items-center gap-1 min-w-0 font-mono text-slate-700">
                            <Smartphone className="w-3 h-3 text-slate-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <EditableExcelCell
                                value={owner.phone || ''}
                                type="phone"
                                placeholder="Phone..."
                                onSave={(val) => {
                                  const trimmed = val.trim();
                                  const digits = trimmed.replace(/\D/g, '');
                                  const clean =
                                    digits.length === 11 && digits.startsWith('1')
                                      ? digits.slice(1)
                                      : digits;
                                  if (trimmed && clean.length < 10) {
                                    toast.warning('Owner Phone phải đủ 10 chữ số Mỹ!');
                                    return;
                                  }
                                  const formatted = trimmed ? formatUsPhoneNumber(clean) : '';
                                  const next = extraOwners.map((o, i) =>
                                    i === idx ? { ...o, phone: formatted } : o
                                  );
                                  return handleExtraOwnersSave(next);
                                }}
                              />
                            </div>
                            {owner.phone && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyText('owner', owner.phone!, `Owner ${idx + 2} Phone`)
                                }
                                className="text-slate-300 hover:text-sky-600 cursor-pointer shrink-0"
                                title="Copy Phone"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1 min-w-0 text-slate-700">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <EditableExcelCell
                                value={owner.email || ''}
                                type="email"
                                placeholder="Email..."
                                onSave={(val) => {
                                  const next = extraOwners.map((o, i) =>
                                    i === idx ? { ...o, email: val.trim() } : o
                                  );
                                  return handleExtraOwnersSave(next);
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 min-w-0 text-slate-600">
                          <Facebook className="w-3 h-3 text-indigo-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <EditableExcelCell
                              value={owner.facebookUrl || ''}
                              type="url"
                              placeholder="Owner FB URL..."
                              onSave={(val) => {
                                const next = extraOwners.map((o, i) =>
                                  i === idx ? { ...o, facebookUrl: val.trim() } : o
                                );
                                return handleExtraOwnersSave(next);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

      {/* 2. DANH SÁCH NOTE (BỎ CHỮ TIMELINE THEO GÓP Ý) */}

      <div ref={timelineListRef} className="flex-1 min-h-[140px] overflow-y-auto bg-white p-3.5">
        {isLoadingNotes ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            <Loader2 className="w-5 h-5 animate-spin mx-auto text-sky-600 mb-2" />
            Đang tải Timeline...
          </div>
        ) : notes.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs space-y-1">
            <MessageSquare className="w-6 h-6 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-600">Chưa có note nào</p>
          </div>
        ) : (
          <div className="relative pl-1">
            {notes.map((note, idx) => {
              const resultCfg = CALL_RESULT_CONFIG[note.callResult] || CALL_RESULT_CONFIG.NOTE_ONLY;
              const isLast = idx === notes.length - 1;
              const isSuccessCall = note.callResult === 'ANSWERED';
              const isCallback = note.callResult === 'CALLBACK';
              const dotBgClass = isSuccessCall
                ? 'bg-emerald-600 text-white'
                : isCallback
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200 text-slate-600';

              return (
                <div key={note.id} className="relative flex gap-3 pb-4 last:pb-1">
                  {/* Đường kẻ dọc nối các mốc Timeline */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[13px] top-7 bottom-0 w-px bg-slate-200"
                    />
                  )}

                  {/* Icon tròn đánh dấu mốc */}
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 shadow-2xs ${dotBgClass}`}
                  >
                    {note.callResult === 'NOTE_ONLY' ? (
                      <FileText className="w-3.5 h-3.5" />
                    ) : (
                      <Phone className="w-3.5 h-3.5" />
                    )}
                  </div>

                  {/* Nội dung mốc Timeline */}
                  <div className="flex-1 min-w-0 pt-0.5 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0 rounded-full border ${resultCfg.badgeClass}`}
                      >
                        {resultCfg.label}
                      </span>
                      {note.nextCallDate && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 bg-sky-50 border border-sky-100 px-2 py-0 rounded-full">
                          <Calendar className="w-2.5 h-2.5" />
                          Hẹn gọi: {note.nextCallDate}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                      {note.content}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Calendar className="w-3 h-3 shrink-0" />
                      <span className="font-mono">
                        {new Date(note.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                        <span className="w-4 h-4 rounded-full bg-slate-800 text-white text-[8px] font-bold inline-flex items-center justify-center">
                          {getInitials(note.authorName, 'SR')}
                        </span>
                        bởi {note.authorName}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* 3. ĐÁY: Ô NHẬP NOTE + CỤM ICON NẰM BÊN TRONG KHUNG INPUT */}
      <div className="px-2.5 py-2 border-t border-slate-200/80 bg-slate-50/50 shrink-0">
        <div className="rounded-xl border border-slate-200 bg-white focus-within:border-blue-500 transition-colors">
          <textarea
            ref={noteTextareaRef}
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSendNote();
              }
            }}
            placeholder="Thêm note mới... (Ctrl + Enter để lưu)"
            className="w-full px-2.5 pt-2 pb-1 bg-transparent focus:outline-none text-xs text-slate-800 resize-none min-h-[44px]"
          />

          <div className="px-2 pb-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Icon chọn kết quả cuộc gọi (+ pill chỉ hiện khi đã chọn khác NOTE_ONLY) */}
              <div ref={callResultMenuRef} className="relative flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsCallResultMenuOpen((prev) => !prev)}
                  title={`Kết quả: ${
                    callResult === 'NOTE_ONLY' ? 'Chọn kết quả cuộc gọi' : CALL_RESULT_CONFIG[callResult].label
                  }`}
                  className={`h-6 flex items-center gap-1 px-1.5 rounded-md cursor-pointer transition-colors ${
                    callResult !== 'NOTE_ONLY'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                      : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  {callResult !== 'NOTE_ONLY' && (
                    <span className="text-[10px] font-bold whitespace-nowrap">
                      {CALL_RESULT_CONFIG[callResult].label}
                    </span>
                  )}
                </button>
                {callResult !== 'NOTE_ONLY' && (
                  <button
                    type="button"
                    onClick={() => setCallResult('NOTE_ONLY')}
                    title="Bỏ chọn kết quả cuộc gọi"
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}

                {isCallResultMenuOpen && (
                  <div className="absolute left-0 bottom-7 z-50 w-40 bg-white border border-slate-200 rounded-xl shadow-lg py-1">
                    {Object.entries(CALL_RESULT_CONFIG).map(([key, cfg]) => {
                      const isSelected = callResult === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setCallResult(key as CallResultType);
                            setIsCallResultMenuOpen(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50 text-blue-700 font-bold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {key === 'NOTE_ONLY' ? 'Note' : cfg.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Icon chọn Next Call Date (+ pill chỉ hiện khi đã chọn ngày) */}
              <div className="relative flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const input = nextCallInputRef.current;
                    if (!input) return;
                    if (typeof (input as any).showPicker === 'function') {
                      (input as any).showPicker();
                    } else {
                      input.click();
                    }
                  }}
                  title={nextCallDate ? `Next Follow-up: ${nextCallDate}` : 'Chọn Next Follow-up'}
                  className={`relative h-6 flex items-center gap-1 px-1.5 rounded-md cursor-pointer transition-colors ${
                    nextCallDate
                      ? 'bg-sky-50 text-sky-700 border border-sky-200/80'
                      : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  {nextCallDate && (
                    <span className="text-[10px] font-mono font-bold whitespace-nowrap">
                      {nextCallDate.slice(8, 10)}/{nextCallDate.slice(5, 7)}
                    </span>
                  )}
                </button>
                {nextCallDate && (
                  <button
                    type="button"
                    onClick={() => setNextCallDate('')}
                    title="Xóa Next Follow-up"
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
                <input
                  ref={nextCallInputRef}
                  type="date"
                  min={today}
                  value={nextCallDate}
                  onChange={(e) => setNextCallDate(e.target.value)}
                  className="sr-only"
                  tabIndex={-1}
                />
              </div>
            </div>

            {/* Nút Lưu Note chỉ icon */}
            <button
              type="button"
              disabled={!content.trim() || isSubmitting}
              onClick={handleSendNote}
              className="h-6 w-7 inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white cursor-pointer transition-colors"
              title="Lưu Note (Ctrl + Enter)"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadPowerWorkspace;
