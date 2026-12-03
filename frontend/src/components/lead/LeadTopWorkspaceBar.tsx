import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  PlusCircle,
  Loader2,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Globe,
  Share2,
  Eye,
  Smartphone,
  Pencil,
} from 'lucide-react';
import { LandlinePhoneIcon } from './PhoneActionCell';
import { leadApi, extractApiErrorMessage } from '../../services/lead.api';
import {
  Lead,
  LeadStatus,
  CreateLeadInput,
  UpdateLeadInput,
  LEAD_STATUS_CONFIG,
  US_STATES,
} from '../../types/lead.types';
import { formatUsPhoneNumber } from '../../utils/phone';
import { parseUsReviewRating } from '../../utils/review';
import { EditableExcelCell } from './EditableExcelCell';
import { ReviewCell } from './ReviewCell';
import { useToast } from '../../contexts/ToastContext';

export type TopWorkspaceMode = 'closed' | 'view' | 'create';

interface LeadTopWorkspaceBarProps {
  mode: TopWorkspaceMode;
  viewingLead: Lead | null;
  onChangeMode: (mode: TopWorkspaceMode) => void;
  onLeadCreated: (lead: Lead) => void;
  onInlineUpdate?: (lead: Lead, updates: UpdateLeadInput) => Promise<void>;
  onInlinePhoneSave?: (
    lead: Lead,
    field: 'hotline' | 'ownerPhone',
    rawVal: string
  ) => Promise<void>;
  onStatusChange?: (lead: Lead, newStatus: LeadStatus) => Promise<void>;
  onOpenTimeline?: (lead: Lead) => void;
}

const STATUS_OPTIONS: LeadStatus[] = [
  'NEW',
  'CALLING',
  'LOW_INTERESTED',
  'HIGH_INTERESTED',
  'HOT_LEAD',
  'WON',
  'LOST',
];

export const LeadTopWorkspaceBar: React.FC<LeadTopWorkspaceBarProps> = ({
  mode,
  viewingLead,
  onChangeMode,
  onLeadCreated,
  onInlineUpdate,
  onInlinePhoneSave,
  onStatusChange,
  onOpenTimeline,
}) => {
  const toast = useToast();
  const restaurantInputRef = useRef<HTMLInputElement>(null);

  // State Form Thêm Lead Mới (2 hàng ngang gọn nhẹ)
  const [restaurantName, setRestaurantName] = useState('');
  const [hotline, setHotline] = useState('');
  const [state, setState] = useState('CA');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [posSystem, setPosSystem] = useState('');

  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [reviewRating, setReviewRating] = useState('');
  const [reviewCount, setReviewCount] = useState('0');
  const [saleNote, setSaleNote] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Kiểm tra trùng Hotline real-time (<20ms)
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [phoneCheckStatus, setPhoneCheckStatus] = useState<
    'idle' | 'available' | 'duplicate' | 'invalid'
  >('idle');
  const [duplicateWarningMsg, setDuplicateWarningMsg] = useState('');

  // Kiểm tra trùng SĐT chủ quán real-time
  const [ownerPhoneCheckStatus, setOwnerPhoneCheckStatus] = useState<
    'idle' | 'available' | 'duplicate'
  >('idle');
  const [duplicateOwnerWarningMsg, setDuplicateOwnerWarningMsg] = useState('');

  const resetForm = useCallback(() => {
    setRestaurantName('');
    setHotline('');
    setState('CA');
    setAddress('');
    setStatus('NEW');
    setPosSystem('');
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setGoogleMapsUrl('');
    setFacebookUrl('');
    setReviewRating('');
    setReviewCount('0');
    setSaleNote('');
    setPhoneCheckStatus('idle');
    setDuplicateWarningMsg('');
    setOwnerPhoneCheckStatus('idle');
    setDuplicateOwnerWarningMsg('');
  }, []);

  useEffect(() => {
    if (mode === 'create') {
      setTimeout(() => restaurantInputRef.current?.focus(), 60);
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'create') return;
    const digits = hotline.replace(/\D/g, '');
    if (!digits) {
      setPhoneCheckStatus('idle');
      setDuplicateWarningMsg('');
      return;
    }
    if (digits.length < 10) {
      setPhoneCheckStatus('invalid');
      setDuplicateWarningMsg('');
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingPhone(true);
      try {
        const res = await leadApi.checkPhoneDuplicate(hotline);
        if (res.isDuplicate) {
          setPhoneCheckStatus('duplicate');
          setDuplicateWarningMsg(
            res.message ||
              `Trùng số với "${res.existingLead?.restaurantName || 'Đã có'}"`
          );
        } else {
          setPhoneCheckStatus('available');
          setDuplicateWarningMsg('');
        }
      } catch {
        setPhoneCheckStatus('idle');
      } finally {
        setIsCheckingPhone(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [hotline, mode]);

  useEffect(() => {
    if (mode !== 'create') return;
    const digits = ownerPhone.replace(/\D/g, '');
    if (!digits || digits.length < 10) {
      setOwnerPhoneCheckStatus('idle');
      setDuplicateOwnerWarningMsg('');
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await leadApi.checkPhoneDuplicate(ownerPhone);
        if (res.isDuplicate) {
          setOwnerPhoneCheckStatus('duplicate');
          setDuplicateOwnerWarningMsg(
            res.message ||
              `Trùng số chủ quán với "${res.existingLead?.restaurantName || 'Đã có'}"`
          );
        } else {
          setOwnerPhoneCheckStatus('available');
          setDuplicateOwnerWarningMsg('');
        }
      } catch {
        setOwnerPhoneCheckStatus('idle');
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [ownerPhone, mode]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!restaurantName.trim() || restaurantName.trim().length < 2) {
      toast.warning('Vui lòng nhập Business Name (ít nhất 2 ký tự)!');
      restaurantInputRef.current?.focus();
      return;
    }
    if (hotline.replace(/\D/g, '').length < 10) {
      toast.warning('Vui lòng nhập Hotline hợp lệ (đủ 10 chữ số Mỹ)!');
      return;
    }
    if (phoneCheckStatus === 'duplicate') {
      toast.error('Hotline này đã bị trùng trên hệ thống!');
      return;
    }
    if (ownerPhoneCheckStatus === 'duplicate') {
      toast.error('SĐT chủ quán này đã bị trùng trên hệ thống!');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateLeadInput = {
        restaurantName: restaurantName.trim(),
        state: state.toUpperCase().trim(),
        hotline: hotline.trim(),
        address: address.trim() || undefined,
        ownerName: ownerName.trim() || undefined,
        ownerPhone: ownerPhone.trim() || undefined,
        ownerEmail: ownerEmail.trim() || undefined,
        googleMapsUrl: googleMapsUrl.trim() || undefined,
        facebookUrl: facebookUrl.trim() || undefined,
        status,
        posSystem: posSystem.trim() || 'Checking...',
        reviewRating: parseUsReviewRating(reviewRating),
        reviewCount: Math.max(0, Number.parseInt(reviewCount || '0', 10) || 0),
        saleNote: saleNote.trim() || undefined,
      };

      const res = await leadApi.createLead(payload);
      toast.success(`Đã thêm "${res.lead.restaurantName}" (${res.lead.leadCustomId})!`);
      onLeadCreated(res.lead);
      resetForm();
      setTimeout(() => restaurantInputRef.current?.focus(), 60);
    } catch (err: any) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (mode === 'closed') return null;

  // ==================== CHẾ ĐỘ XEM CHI TIẾT 1 DÒNG (2 HÀNG NGANG) ====================
  if (mode === 'view' && viewingLead) {
    const statusCfg = LEAD_STATUS_CONFIG[viewingLead.status];
    return (
      <div className="border-b border-sky-200/80 bg-sky-50/45 px-3 py-2.5 text-xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-sky-700 uppercase tracking-wide">
              <Eye className="w-3.5 h-3.5" />
              Chi tiết:
            </span>
            <span className="font-mono font-bold text-slate-600 shrink-0">
              {viewingLead.leadCustomId}
            </span>
            <div className="font-black text-slate-900 min-w-[140px] max-w-[280px]">
              {onInlineUpdate ? (
                <EditableExcelCell
                  value={viewingLead.restaurantName}
                  onSave={(val) => {
                    if (!val.trim()) return;
                    return onInlineUpdate(viewingLead, { restaurantName: val.trim() });
                  }}
                />
              ) : (
                <span className="truncate">{viewingLead.restaurantName}</span>
              )}
            </div>
            {onStatusChange ? (
              <select
                value={viewingLead.status}
                onChange={(e) => onStatusChange(viewingLead, e.target.value as LeadStatus)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer focus:outline-none ${
                  statusCfg
                    ? `${statusCfg.bgClass} ${statusCfg.textClass} ${statusCfg.borderClass}`
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st} className="bg-white text-slate-800">
                    {LEAD_STATUS_CONFIG[st].label}
                  </option>
                ))}
              </select>
            ) : (
              statusCfg && (
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusCfg.bgClass} ${statusCfg.textClass} ${statusCfg.borderClass}`}
                >
                  {statusCfg.label}
                </span>
              )
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeMode('create')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#071E3D] hover:bg-[#0B2A52] text-white text-[11px] font-bold cursor-pointer transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5 text-sky-300" />
              <span>Thêm Lead Mới</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('closed')}
              title="Đóng khung xem chi tiết"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2 HÀNG NGANG CHI TIẾT (HỖ TRỢ DOUBLE-CLICK SỬA INLINE NHƯ TRONG BẢNG) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Hotline</div>
            <div className="font-semibold text-sky-700 flex items-center gap-1.5">
              <LandlinePhoneIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <div className="min-w-0 flex-1">
                {onInlinePhoneSave ? (
                  <EditableExcelCell
                    value={viewingLead.hotline || ''}
                    type="phone"
                    onSave={(val) => onInlinePhoneSave(viewingLead, 'hotline', val)}
                  />
                ) : (
                  <span className="truncate">{viewingLead.hotline || '—'}</span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Bang (State)</div>
            {onInlineUpdate ? (
              <select
                value={viewingLead.state}
                onChange={(e) => onInlineUpdate(viewingLead, { state: e.target.value })}
                className="w-full font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer text-xs py-0.5"
              >
                {US_STATES.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.code} - {st.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="font-semibold text-slate-800 truncate">{viewingLead.state || '—'}</div>
            )}
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80 lg:col-span-2">
            <div className="text-[10px] font-bold text-slate-400">Address (Địa chỉ)</div>
            <div className="font-medium text-slate-800">
              {onInlineUpdate ? (
                <EditableExcelCell
                  value={viewingLead.address || ''}
                  placeholder="Chưa có địa chỉ"
                  onSave={(val) => onInlineUpdate(viewingLead, { address: val.trim() })}
                />
              ) : (
                <span className="truncate">{viewingLead.address || 'Chưa có địa chỉ'}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">POS / System</div>
            <div className="font-medium text-slate-800">
              {onInlineUpdate ? (
                <EditableExcelCell
                  value={viewingLead.posSystem || 'Checking...'}
                  onSave={(val) =>
                    onInlineUpdate(viewingLead, { posSystem: val.trim() || 'Checking...' })
                  }
                />
              ) : (
                <span className="truncate">{viewingLead.posSystem || 'Checking...'}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Review # / Call #</div>
            <div className="flex items-center justify-between gap-1">
              {onInlineUpdate ? (
                <div className="min-w-0">
                  <ReviewCell
                    reviewRating={viewingLead.reviewRating}
                    reviewCount={viewingLead.reviewCount}
                    reviewUpdatedAt={viewingLead.reviewUpdatedAt}
                    onSave={(updates) => onInlineUpdate(viewingLead, updates)}
                  />
                </div>
              ) : (
                <span className="font-mono font-semibold text-slate-800">
                  {viewingLead.reviewCount ?? 0}
                </span>
              )}
              <span className="text-[11px] font-mono text-slate-500 shrink-0">
                • {viewingLead.callCount ?? 0} calls
              </span>
            </div>
          </div>

          {/* Hàng 2 */}
          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Owner Name</div>
            <div className="font-medium text-slate-800">
              {onInlineUpdate ? (
                <EditableExcelCell
                  value={viewingLead.ownerName || ''}
                  onSave={(val) => onInlineUpdate(viewingLead, { ownerName: val.trim() })}
                />
              ) : (
                <span className="truncate">{viewingLead.ownerName || '—'}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Owner Phone</div>
            <div className="font-semibold text-sky-700 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <div className="min-w-0 flex-1">
                {onInlinePhoneSave ? (
                  <EditableExcelCell
                    value={viewingLead.ownerPhone || ''}
                    type="phone"
                    onSave={(val) => onInlinePhoneSave(viewingLead, 'ownerPhone', val)}
                  />
                ) : (
                  <span className="truncate">{viewingLead.ownerPhone || '—'}</span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Email</div>
            <div className="font-medium text-slate-700">
              {onInlineUpdate ? (
                <EditableExcelCell
                  value={viewingLead.ownerEmail || ''}
                  type="email"
                  onSave={(val) => onInlineUpdate(viewingLead, { ownerEmail: val.trim() })}
                />
              ) : (
                <span className="truncate">{viewingLead.ownerEmail || '—'}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80">
            <div className="text-[10px] font-bold text-slate-400">Maps & Facebook</div>
            <div className="flex items-center gap-2 mt-0.5">
              {onInlineUpdate ? (
                <>
                  <EditableExcelCell
                    value={viewingLead.googleMapsUrl || ''}
                    type="url"
                    placeholder="No Maps"
                    onSave={(val) => onInlineUpdate(viewingLead, { googleMapsUrl: val.trim() })}
                    displayRender={(val) =>
                      val ? (
                        <a
                          href={String(val)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-sky-600 hover:underline font-semibold"
                        >
                          <Globe className="w-3 h-3" /> Maps
                        </a>
                      ) : (
                        <span className="text-slate-300">No Maps</span>
                      )
                    }
                  />
                  <EditableExcelCell
                    value={viewingLead.facebookUrl || ''}
                    type="url"
                    placeholder="No FB"
                    onSave={(val) => onInlineUpdate(viewingLead, { facebookUrl: val.trim() })}
                    displayRender={(val) =>
                      val ? (
                        <a
                          href={String(val)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                        >
                          <Share2 className="w-3 h-3" /> FB
                        </a>
                      ) : (
                        <span className="text-slate-300">No FB</span>
                      )
                    }
                  />
                </>
              ) : (
                <>
                  {viewingLead.googleMapsUrl ? (
                    <a
                      href={viewingLead.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sky-600 hover:underline font-semibold"
                    >
                      <Globe className="w-3 h-3" /> Maps
                    </a>
                  ) : (
                    <span className="text-slate-300">No Maps</span>
                  )}
                  {viewingLead.facebookUrl ? (
                    <a
                      href={viewingLead.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                    >
                      <Share2 className="w-3 h-3" /> FB
                    </a>
                  ) : (
                    <span className="text-slate-300">No FB</span>
                  )}
                </>
              )}
            </div>
          </div>

          <div
            onDoubleClick={() => onOpenTimeline?.(viewingLead)}
            title={
              onOpenTimeline
                ? 'Nhấp đúp hoặc bấm icon cây bút để mở Timeline Note'
                : undefined
            }
            className={`bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80 lg:col-span-2 ${
              onOpenTimeline ? 'cursor-pointer hover:border-sky-300 hover:bg-sky-50/40 transition-colors' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-slate-400">Sale Note mới nhất</span>
              {onOpenTimeline && (
                <button
                  type="button"
                  onClick={() => onOpenTimeline(viewingLead)}
                  title="Mở Timeline Note"
                  className="text-slate-400 hover:text-sky-600 p-0.5 rounded cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="font-medium text-slate-800 truncate mt-0.5">
              {viewingLead.latestNote || 'Nhấp đúp để thêm ghi chú & mở Timeline...'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== CHẾ ĐỘ THÊM LEAD MỚI (2 HÀNG NGANG, KHÔNG CHE BẢNG) ====================
  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSubmitting) {
          e.preventDefault();
          handleSubmit();
        }
      }}
      className="border-b border-sky-200 bg-slate-50/90 px-3 py-2.5 text-xs space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#071E3D] uppercase tracking-wide">
            <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
            Form Thêm Lead Mới
          </span>
          <span className="text-[11px] text-slate-500 hidden sm:inline">
            • Nhấn <kbd className="px-1 py-0.5 rounded bg-white border border-slate-200 font-mono">Ctrl+Enter</kbd> để lưu nhanh
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {viewingLead && (
            <button
              type="button"
              onClick={() => onChangeMode('view')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#071E3D] hover:bg-[#0B2A52] text-white text-[11px] font-bold cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-sky-300" />
              <span>Xem dòng đang chọn</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeMode('closed')}
            title="Đóng form thêm nhanh"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* HÀNG 1 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
            Business Name <span className="text-rose-500">*</span>
          </label>
          <input
            ref={restaurantInputRef}
            type="text"
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            placeholder="VD: Pho 79 Restaurant"
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="text-[10px] font-bold text-slate-600">
              Hotline <span className="text-rose-500">*</span>
            </label>
            {isCheckingPhone && <Loader2 className="w-3 h-3 animate-spin text-sky-600" />}
            {!isCheckingPhone && phoneCheckStatus === 'available' && (
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
            )}
            {!isCheckingPhone && phoneCheckStatus === 'duplicate' && (
              <span title={duplicateWarningMsg} className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5">
                <AlertCircle className="w-3 h-3" /> Trùng!
              </span>
            )}
          </div>
          <input
            type="text"
            value={hotline}
            onChange={(e) => setHotline(formatUsPhoneNumber(e.target.value))}
            placeholder="(714) 555-0199"
            className={`w-full px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none ${
              phoneCheckStatus === 'duplicate'
                ? 'bg-rose-50 border-rose-300'
                : 'bg-white border-slate-200 focus:border-sky-500'
            }`}
            required
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
            State <span className="text-rose-500">*</span>
          </label>
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          >
            {US_STATES.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} - {st.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Address (Địa chỉ)</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="123 Main St, City..."
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as LeadStatus)}
            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 font-semibold"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {LEAD_STATUS_CONFIG[st].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">POS / System</label>
          <input
            type="text"
            value={posSystem}
            onChange={(e) => setPosSystem(e.target.value)}
            placeholder="Toast, Square... (Checking...)"
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* HÀNG 2 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 items-end">
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Owner Name</label>
          <input
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="Tên chủ quán"
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="text-[10px] font-bold text-slate-600">Owner Phone</label>
            {ownerPhoneCheckStatus === 'available' && (
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            )}
            {ownerPhoneCheckStatus === 'duplicate' && (
              <span title={duplicateOwnerWarningMsg} className="text-[10px] font-bold text-rose-600">
                Trùng!
              </span>
            )}
          </div>
          <input
            type="text"
            value={ownerPhone}
            onChange={(e) => setOwnerPhone(formatUsPhoneNumber(e.target.value))}
            placeholder="(714) 555-0288"
            className={`w-full px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none ${
              ownerPhoneCheckStatus === 'duplicate'
                ? 'bg-rose-50 border-rose-300'
                : 'bg-white border-slate-200 focus:border-sky-500'
            }`}
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Email</label>
          <input
            type="email"
            value={ownerEmail}
            onChange={(e) => setOwnerEmail(e.target.value)}
            placeholder="owner@domain.com"
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Google Maps URL</label>
          <input
            type="url"
            value={googleMapsUrl}
            onChange={(e) => setGoogleMapsUrl(e.target.value)}
            placeholder="https://maps.app.goo.gl/..."
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Facebook URL</label>
          <input
            type="url"
            value={facebookUrl}
            onChange={(e) => setFacebookUrl(e.target.value)}
            placeholder="https://facebook.com/..."
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
            Rating / Review # & Note
          </label>
          <div className="flex gap-1">
            <input
              type="text"
              inputMode="decimal"
              value={reviewRating}
              onChange={(e) => setReviewRating(e.target.value)}
              placeholder="4.7"
              title="Điểm sao (0.0 - 5.0, dùng dấu chấm Mỹ)"
              className="w-11 px-1.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-center"
            />
            <input
              type="number"
              min={0}
              value={reviewCount}
              onChange={(e) => setReviewCount(e.target.value)}
              title="Số lượng review"
              className="w-14 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
            />
            <input
              type="text"
              value={saleNote}
              onChange={(e) => setSaleNote(e.target.value)}
              placeholder="Sale Note..."
              className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="submit"
            disabled={
              isSubmitting ||
              phoneCheckStatus === 'duplicate' ||
              ownerPhoneCheckStatus === 'duplicate'
            }
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer transition-colors"
          >
            {isSubmitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>Lưu Lead</span>
          </button>
        </div>
      </div>
    </form>
  );
};
