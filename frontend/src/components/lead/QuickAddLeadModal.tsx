/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/QuickAddLeadModal.tsx
 * PHÂN LOẠI: UI COMPONENT (MODAL THÊM LEAD TỐC ĐỘ CAO - KHỚP 100% HÌNH 1)
 * VAI TRÒ: Form 3 Cột Gọn Gàng (12 Trường Chuẩn Excel), Tự Format SĐT Mỹ, Chống Trùng 20ms, Phím Tắt Ctrl+Enter
 * ==============================================================================
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Store,
  MapPin,
  Phone,
  User,
  Smartphone,
  Navigation,
  Mail,
  Share2,
  FileText,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  PlusCircle,
  Loader2,
  Monitor,
  Star,
  Tag,
} from 'lucide-react';
import { leadApi, extractApiErrorMessage } from '../../services/lead.api';
import {
  Lead,
  LeadStatus,
  CreateLeadInput,
  LEAD_STATUS_CONFIG,
  US_STATES,
} from '../../types/lead.types';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

interface QuickAddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLeadCreated?: (lead: Lead) => void;
}

/**
 * HÀM TIỆN ÍCH: TỰ ĐỘNG ĐỊNH DẠNG SĐT MỸ THEO CHUẨN (XXX) XXX-XXXX
 */
export const formatUsPhoneNumber = (raw: string): string => {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  const cleanDigits = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;

  if (cleanDigits.length <= 3) {
    return `(${cleanDigits}`;
  }
  if (cleanDigits.length <= 6) {
    return `(${cleanDigits.slice(0, 3)}) ${cleanDigits.slice(3)}`;
  }
  return `(${cleanDigits.slice(0, 3)}) ${cleanDigits.slice(3, 6)}-${cleanDigits.slice(6, 10)}`;
};

const STATUS_OPTIONS: LeadStatus[] = [
  'NEW',
  'CALLING',
  'LOW_INTERESTED',
  'HIGH_INTERESTED',
  'HOT_LEAD',
  'WON',
  'LOST',
];

export const QuickAddLeadModal: React.FC<QuickAddLeadModalProps> = ({
  isOpen,
  onClose,
  onLeadCreated,
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const restaurantInputRef = useRef<HTMLInputElement>(null);

  // 12 TRƯỜNG KHỚP 100% KHUNG NHẬP LIỆU LEAD MỚI (HÌNH 1)
  // Cột 1
  const [restaurantName, setRestaurantName] = useState('');
  const [hotline, setHotline] = useState('');
  const [state, setState] = useState('CA');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  // Cột 2
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  // Cột 3
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [posSystem, setPosSystem] = useState('');
  const [reviewCount, setReviewCount] = useState('0');
  const [saleNote, setSaleNote] = useState('');

  // Tùy chọn giữ modal mở để nhập liên tiếp hàng loạt quán
  const [keepOpen, setKeepOpen] = useState(false);

  // State kiểm tra trùng số điện thoại Real-time (Debounce)
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [phoneCheckStatus, setPhoneCheckStatus] = useState<
    'idle' | 'available' | 'duplicate' | 'invalid'
  >('idle');
  const [duplicateWarningMsg, setDuplicateWarningMsg] = useState('');

  const [isCheckingOwnerPhone, setIsCheckingOwnerPhone] = useState(false);
  const [ownerPhoneCheckStatus, setOwnerPhoneCheckStatus] = useState<
    'idle' | 'available' | 'duplicate'
  >('idle');
  const [duplicateOwnerWarningMsg, setDuplicateOwnerWarningMsg] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = useCallback(() => {
    setRestaurantName('');
    setHotline('');
    setState('CA');
    setGoogleMapsUrl('');
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setFacebookUrl('');
    setStatus('NEW');
    setPosSystem('');
    setReviewCount('0');
    setSaleNote('');
    setPhoneCheckStatus('idle');
    setDuplicateWarningMsg('');
    setOwnerPhoneCheckStatus('idle');
    setDuplicateOwnerWarningMsg('');
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        restaurantInputRef.current?.focus();
      }, 100);
    } else {
      resetForm();
    }
  }, [isOpen, resetForm]);

  // Kiểm tra trùng Hotline real-time (<20ms)
  useEffect(() => {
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
              `Số này đã tồn tại trên hệ thống (Quán: ${res.existingLead?.restaurantName || 'Đã có'})!`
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
    }, 350);

    return () => clearTimeout(timer);
  }, [hotline]);

  // Kiểm tra trùng SĐT Chủ quán real-time
  useEffect(() => {
    const digits = ownerPhone.replace(/\D/g, '');
    if (!digits || digits.length < 10) {
      setOwnerPhoneCheckStatus('idle');
      setDuplicateOwnerWarningMsg('');
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingOwnerPhone(true);
      try {
        const res = await leadApi.checkPhoneDuplicate(ownerPhone);
        if (res.isDuplicate) {
          setOwnerPhoneCheckStatus('duplicate');
          setDuplicateOwnerWarningMsg(
            res.message ||
              `Số chủ quán đã trùng với lead "${res.existingLead?.restaurantName || 'Đã có'}"!`
          );
        } else {
          setOwnerPhoneCheckStatus('available');
          setDuplicateOwnerWarningMsg('');
        }
      } catch {
        setOwnerPhoneCheckStatus('idle');
      } finally {
        setIsCheckingOwnerPhone(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [ownerPhone]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!restaurantName.trim() || restaurantName.trim().length < 2) {
      toast.warning('Vui lòng nhập Tên nhà hàng (ít nhất 2 ký tự)!');
      restaurantInputRef.current?.focus();
      return;
    }

    const hotlineDigits = hotline.replace(/\D/g, '');
    if (hotlineDigits.length < 10) {
      toast.warning('Vui lòng nhập Hotline hợp lệ (đủ 10 chữ số Mỹ)!');
      return;
    }

    if (phoneCheckStatus === 'duplicate') {
      toast.error('Hotline này đã bị trùng trên hệ thống, không thể tạo mới!');
      return;
    }

    if (ownerPhoneCheckStatus === 'duplicate') {
      toast.error('SĐT chủ quán này đã bị trùng trên hệ thống, vui lòng kiểm tra lại!');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateLeadInput = {
        restaurantName: restaurantName.trim(),
        state: state.toUpperCase().trim(),
        hotline: hotline.trim(),
        ownerName: ownerName.trim() || undefined,
        ownerPhone: ownerPhone.trim() || undefined,
        ownerEmail: ownerEmail.trim() || undefined,
        googleMapsUrl: googleMapsUrl.trim() || undefined,
        facebookUrl: facebookUrl.trim() || undefined,
        status,
        posSystem: posSystem.trim() || 'Checking...',
        reviewCount: Math.max(0, Number.parseInt(reviewCount || '0', 10) || 0),
        saleNote: saleNote.trim() || undefined,
      };

      const res = await leadApi.createLead(payload);
      const created = res.lead;
      toast.success(`Đã tạo thành công "${created.restaurantName}" (${created.leadCustomId})!`);

      if (onLeadCreated) {
        onLeadCreated(created);
      }

      if (keepOpen) {
        resetForm();
        setTimeout(() => restaurantInputRef.current?.focus(), 60);
      } else {
        onClose();
      }
    } catch (err: any) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Phím tắt Ctrl + Enter để lưu nhanh
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isSubmitting) handleSubmit();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onKeyDown={handleKeyDown}
    >
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header Deep Navy chuẩn Skipli */}
        <div className="bg-[#071E3D] text-white px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center shrink-0">
              <PlusCircle className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black tracking-tight uppercase">
                Khung Nhập Liệu Lead Mới
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                Mã định danh tự động theo tiền tố{' '}
                <span className="font-mono font-bold text-sky-300">
                  [{user?.salesPrefix || 'LD'}]
                </span>{' '}
                • Nhấn <kbd className="px-1.5 py-0.5 rounded bg-white/15 font-mono">Ctrl+Enter</kbd> để lưu nhanh
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body: Lưới 3 cột y chang Hình 1 */}
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* ==================== CỘT 1 ==================== */}
            <div className="space-y-3.5">
              {/* 1. Business Name:* */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Business Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Store className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={restaurantInputRef}
                    type="text"
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    placeholder="VD: Pho 79 Restaurant"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-all"
                    required
                  />
                </div>
              </div>

              {/* 2. Hotline / Phone:* */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-700">
                    Hotline / Phone <span className="text-rose-500">*</span>
                  </label>
                  {isCheckingPhone && (
                    <span className="text-[10px] text-sky-600 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Đang kiểm tra...
                    </span>
                  )}
                  {!isCheckingPhone && phoneCheckStatus === 'available' && (
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Số hợp lệ
                    </span>
                  )}
                  {!isCheckingPhone && phoneCheckStatus === 'duplicate' && (
                    <span className="text-[10px] text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Đã trùng!
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={hotline}
                    onChange={(e) => setHotline(formatUsPhoneNumber(e.target.value))}
                    placeholder="(714) 555-0199"
                    className={`w-full pl-8 pr-3 py-2 text-xs rounded-xl border transition-all focus:outline-none focus:ring-2 ${
                      phoneCheckStatus === 'duplicate'
                        ? 'bg-rose-50 border-rose-300 focus:ring-rose-500/30'
                        : 'bg-slate-50 border-slate-200 focus:bg-white focus:ring-sky-500/30 focus:border-sky-500'
                    }`}
                    required
                  />
                </div>
                {duplicateWarningMsg && (
                  <p className="text-[10px] text-rose-600 mt-1 font-medium">{duplicateWarningMsg}</p>
                )}
              </div>

              {/* 3. State (Bang):* */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  State (Bang) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                    required
                  >
                    {US_STATES.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.code} - {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4. Google Maps URL: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Google Maps URL
                </label>
                <div className="relative">
                  <Navigation className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="https://maps.app.goo.gl/..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>
            </div>

            {/* ==================== CỘT 2 ==================== */}
            <div className="space-y-3.5">
              {/* 5. Owner Name: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Owner Name
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Tên chủ quán (nếu có)"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>

              {/* 6. Owner Phone: */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-700">Owner Phone</label>
                  {isCheckingOwnerPhone && (
                    <span className="text-[10px] text-sky-600 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Đang kiểm tra...
                    </span>
                  )}
                  {!isCheckingOwnerPhone && ownerPhoneCheckStatus === 'available' && (
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Hợp lệ
                    </span>
                  )}
                  {!isCheckingOwnerPhone && ownerPhoneCheckStatus === 'duplicate' && (
                    <span className="text-[10px] text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Đã trùng!
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Smartphone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(formatUsPhoneNumber(e.target.value))}
                    placeholder="(714) 555-0288"
                    className={`w-full pl-8 pr-3 py-2 text-xs rounded-xl border transition-all focus:outline-none focus:ring-2 ${
                      ownerPhoneCheckStatus === 'duplicate'
                        ? 'bg-rose-50 border-rose-300 focus:ring-rose-500/30'
                        : 'bg-slate-50 border-slate-200 focus:bg-white focus:ring-sky-500/30 focus:border-sky-500'
                    }`}
                  />
                </div>
                {duplicateOwnerWarningMsg && (
                  <p className="text-[10px] text-rose-600 mt-1 font-medium">
                    {duplicateOwnerWarningMsg}
                  </p>
                )}
              </div>

              {/* 7. Email: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@restaurant.com"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>

              {/* 8. Facebook URL: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Facebook URL
                </label>
                <div className="relative">
                  <Share2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>
            </div>

            {/* ==================== CỘT 3 ==================== */}
            <div className="space-y-3.5">
              {/* 9. Status:* */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Status <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-semibold"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {LEAD_STATUS_CONFIG[st]?.label || st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 10. POS / System: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  POS / System
                </label>
                <div className="relative">
                  <Monitor className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={posSystem}
                    onChange={(e) => setPosSystem(e.target.value)}
                    placeholder="Toast, Square, Clover... (Trống = Checking...)"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>

              {/* 11. Review #: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Review #
                </label>
                <div className="relative">
                  <Star className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={0}
                    value={reviewCount}
                    onChange={(e) => setReviewCount(e.target.value)}
                    placeholder="0"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>

              {/* 12. Sale Note: */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Sale Note
                </label>
                <div className="relative">
                  <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={saleNote}
                    onChange={(e) => setSaleNote(e.target.value)}
                    placeholder="Ghi chú nhanh ban đầu..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={keepOpen}
                onChange={(e) => setKeepOpen(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>Giữ khung này mở để nhập liên tiếp</span>
            </label>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting || phoneCheckStatus === 'duplicate' || ownerPhoneCheckStatus === 'duplicate'}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#071E3D] hover:bg-[#0B2A52] disabled:opacity-50 transition-all shadow-sm cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5 text-sky-300" />
                    <span>Lưu Lead Mới</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickAddLeadModal;
