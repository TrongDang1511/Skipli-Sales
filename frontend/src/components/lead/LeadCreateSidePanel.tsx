/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/LeadCreateSidePanel.tsx
 * VAI TRÒ: Panel Thêm Lead Mới bên phải (Split View) bố cục 2 cột song song
 *          Không dùng accordion thu gọn, nút Lưu trên header, bỏ nút Hủy, Note luôn mở lớn.
 * ==============================================================================
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Phone,
  User,
  Mail,
  Globe,
  MapPin,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Share2,
  Save,
  Info,
  ChevronDown,
  Check,
  Plus,
} from 'lucide-react';
import { leadApi, extractApiErrorMessage } from '../../services/lead.api';
import {
  Lead,
  LeadStatus,
  CreateLeadInput,
  AdditionalOwner,
  LEAD_STATUS_CONFIG,
  US_STATES,
} from '../../types/lead.types';
import { formatUsPhoneNumber } from '../../utils/phone';
import { parseUsReviewRating } from '../../utils/review';
import { useToast } from '../../contexts/ToastContext';
import { PosSystemPicker, OoDeliveryMultiPicker } from './LeadSystemPickers';

interface LeadCreateSidePanelProps {
  onClose: () => void;
  onLeadCreated: (lead: Lead, keepOpen: boolean) => void;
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

export const LeadCreateSidePanel: React.FC<LeadCreateSidePanelProps> = ({
  onClose,
  onLeadCreated,
}) => {
  const toast = useToast();
  const restaurantInputRef = useRef<HTMLInputElement>(null);

  const [restaurantName, setRestaurantName] = useState('');
  const [state, setState] = useState('CA');
  const [hotline, setHotline] = useState('');
  const [reviewRating, setReviewRating] = useState('');
  const [reviewCount, setReviewCount] = useState('0');

  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [additionalOwners, setAdditionalOwners] = useState<AdditionalOwner[]>([]);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');

  const [facebookUrl, setFacebookUrl] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [posSystem, setPosSystem] = useState('Checking...');
  const [onlineOrdering, setOnlineOrdering] = useState<string[]>([]);

  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [saleNote, setSaleNote] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [keepOpenAfterSave, setKeepOpenAfterSave] = useState(false);
  const [isAddMoreHintOpen, setIsAddMoreHintOpen] = useState(false);
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setIsStatusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Kiểm tra trùng Hotline real-time (<20ms)
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [phoneCheckStatus, setPhoneCheckStatus] = useState<
    'idle' | 'available' | 'duplicate' | 'invalid'
  >('idle');
  const [duplicateWarningMsg, setDuplicateWarningMsg] = useState('');

  // Kiểm tra trùng Owner Phone real-time
  const [ownerPhoneCheckStatus, setOwnerPhoneCheckStatus] = useState<
    'idle' | 'available' | 'duplicate'
  >('idle');
  const [duplicateOwnerWarningMsg, setDuplicateOwnerWarningMsg] = useState('');

  const resetForm = useCallback(() => {
    setRestaurantName('');
    setState('CA');
    setHotline('');
    setReviewRating('');
    setReviewCount('0');
    setOwnerName('');
    setOwnerPhone('');
    setAdditionalOwners([]);
    setWebsiteUrl('');
    setOwnerEmail('');
    setFacebookUrl('');
    setGoogleMapsUrl('');
    setPosSystem('Checking...');
    setOnlineOrdering([]);
    setAddress('');
    setStatus('NEW');
    setSaleNote('');
    setPhoneCheckStatus('idle');
    setDuplicateWarningMsg('');
    setOwnerPhoneCheckStatus('idle');
    setDuplicateOwnerWarningMsg('');
  }, []);

  useEffect(() => {
    setTimeout(() => restaurantInputRef.current?.focus(), 60);
  }, []);

  // Debounce check trùng Hotline
  useEffect(() => {
    const clean = hotline.replace(/\D/g, '');
    if (clean.length === 0) {
      setPhoneCheckStatus('idle');
      setDuplicateWarningMsg('');
      return;
    }
    if (clean.length < 10) {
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
          setDuplicateWarningMsg(res.message || 'Số điện thoại này đã tồn tại trên hệ thống!');
        } else {
          setPhoneCheckStatus('available');
          setDuplicateWarningMsg('');
        }
      } catch {
        setPhoneCheckStatus('idle');
      } finally {
        setIsCheckingPhone(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [hotline]);

  // Debounce check trùng Owner Phone
  useEffect(() => {
    const clean = ownerPhone.replace(/\D/g, '');
    if (clean.length < 10) {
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
            res.message || 'SĐT chủ quán này đã trùng với nhà hàng khác!'
          );
        } else {
          setOwnerPhoneCheckStatus('available');
          setDuplicateOwnerWarningMsg('');
        }
      } catch {
        setOwnerPhoneCheckStatus('idle');
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [ownerPhone]);

  const handleAddExtraOwner = () => {
    setAdditionalOwners((prev) => [
      ...prev,
      { name: '', phone: '', email: '', facebookUrl: '' },
    ]);
  };

  const handleUpdateExtraOwner = (
    index: number,
    field: keyof AdditionalOwner,
    value: string
  ) => {
    setAdditionalOwners((prev) =>
      prev.map((owner, idx) => (idx === index ? { ...owner, [field]: value } : owner))
    );
  };

  const handleRemoveExtraOwner = (index: number) => {
    setAdditionalOwners((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!restaurantName.trim() || restaurantName.trim().length < 2) {
      toast.warning('Vui lòng nhập tên nhà hàng (ít nhất 2 ký tự)!');
      return;
    }
    const cleanDigits = hotline.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      toast.warning('Hotline phải đủ 10 chữ số Mỹ!');
      return;
    }
    if (phoneCheckStatus === 'duplicate') {
      toast.error(duplicateWarningMsg || 'Hotline đã bị trùng!');
      return;
    }
    if (ownerPhoneCheckStatus === 'duplicate') {
      toast.error(duplicateOwnerWarningMsg || 'SĐT chủ quán đã bị trùng!');
      return;
    }

    // Kiểm tra nhanh SĐT hợp lệ & không trùng cho Owner 2, 3, 4...
    for (let i = 0; i < additionalOwners.length; i++) {
      const rawExtraPhone = (additionalOwners[i].phone || '').trim();
      if (rawExtraPhone !== '' && rawExtraPhone.replace(/\D/g, '').length < 10) {
        toast.warning(`Số điện thoại của Owner ${i + 2} phải đủ 10 chữ số Mỹ!`);
        return;
      }
    }

    const cleanedExtraOwners: AdditionalOwner[] = additionalOwners
      .map((o) => ({
        name: o.name?.trim() || '',
        phone: o.phone?.trim() ? formatUsPhoneNumber(o.phone) : '',
        email: o.email?.trim() || '',
        facebookUrl: o.facebookUrl?.trim() || '',
      }))
      .filter((o) => o.name || o.phone || o.email || o.facebookUrl);

    setIsSubmitting(true);
    try {
      const payload: CreateLeadInput = {
        restaurantName: restaurantName.trim(),
        state: state.toUpperCase().trim(),
        hotline: formatUsPhoneNumber(hotline),
        status,
        ownerName: ownerName.trim() || undefined,
        ownerPhone: ownerPhone.trim() ? formatUsPhoneNumber(ownerPhone) : undefined,
        ownerEmail: ownerEmail.trim() || undefined,
        additionalOwners: cleanedExtraOwners.length > 0 ? cleanedExtraOwners : undefined,
        websiteUrl: websiteUrl.trim() || undefined,
        address: address.trim() || undefined,
        posSystem: posSystem.trim() || 'Checking...',
        onlineOrdering,
        reviewRating: parseUsReviewRating(reviewRating),
        reviewCount: Math.max(0, Number.parseInt(reviewCount || '0', 10) || 0),
        googleMapsUrl: googleMapsUrl.trim() || undefined,
        facebookUrl: facebookUrl.trim() || undefined,
        saleNote: saleNote.trim() || undefined,
      };

      const res = await leadApi.createLead(payload);
      toast.success(`Đã thêm "${res.lead.restaurantName}" (${res.lead.leadCustomId})!`);
      onLeadCreated(res.lead, keepOpenAfterSave);
      resetForm();
      if (keepOpenAfterSave) {
        setTimeout(() => restaurantInputRef.current?.focus(), 60);
      }
    } catch (err: any) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStatusCfg = LEAD_STATUS_CONFIG[status];

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSubmitting) {
          e.preventDefault();
          handleSubmit();
        }
      }}
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-full max-h-[calc(100vh-20px)] overflow-hidden"
    >
      {/* HEADER: Tiêu đề + Checkbox Giữ panel + Nút Lưu ở góc trên phải + Nút X đóng */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
        <h3 className="text-sm font-black text-slate-900">Thêm Lead Mới</h3>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center gap-1">
            <label
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer select-none"
              title="Chọn ô này để nhập liên tiếp nhiều danh sách khách hàng mà không đóng cửa sổ"
            >
              <input
                type="checkbox"
                checked={keepOpenAfterSave}
                onChange={(e) => setKeepOpenAfterSave(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span>Add More List</span>
            </label>
            <button
              type="button"
              onClick={() => setIsAddMoreHintOpen((prev) => !prev)}
              onMouseEnter={() => setIsAddMoreHintOpen(true)}
              onMouseLeave={() => setIsAddMoreHintOpen(false)}
              className="text-slate-400 hover:text-blue-600 cursor-pointer"
              aria-label="Giải thích Add More List"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
            {isAddMoreHintOpen && (
              <div className="absolute right-0 top-6 z-50 w-56 p-2 rounded-lg bg-slate-900 text-white text-[11px] leading-snug shadow-lg">
                Chọn ô này để nhập liên tiếp nhiều danh sách khách hàng mà không đóng cửa sổ.
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || phoneCheckStatus === 'duplicate'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            {isSubmitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Lưu</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Đóng"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BODY 2 CỘT SONG SONG (KHÔNG THU GỌN) */}
      <div className="p-3.5 space-y-2.5 overflow-y-auto flex-1 text-xs">
        {/* Hàng 1: Tên nhà hàng (2/3) + State (1/3 - Chỉ hiện mã bang 2 ký tự) */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Tên nhà hàng <span className="text-rose-500">*</span>
            </label>
            <input
              ref={restaurantInputRef}
              type="text"
              required
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              placeholder="VD: Pho 79 Restaurant"
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              State <span className="text-rose-500">*</span>
            </label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {US_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hàng 2: Hotline + Rating / Review */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>
                Hotline <span className="text-rose-500">*</span>
              </span>
              {isCheckingPhone && <Loader2 className="w-3 h-3 animate-spin text-blue-500" />}
              {!isCheckingPhone && phoneCheckStatus === 'available' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Hợp lệ
                </span>
              )}
              {!isCheckingPhone && phoneCheckStatus === 'duplicate' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] text-rose-600 font-semibold">
                  <AlertCircle className="w-3 h-3" /> Trùng
                </span>
              )}
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={hotline}
                onChange={(e) => setHotline(formatUsPhoneNumber(e.target.value))}
                placeholder="(xxx) xxx-xxxx"
                className={`w-full pl-8 pr-2.5 py-1.5 bg-white border rounded-lg text-xs font-mono focus:outline-none ${
                  phoneCheckStatus === 'duplicate'
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'
                }`}
              />
            </div>
            {phoneCheckStatus === 'duplicate' && duplicateWarningMsg && (
              <p className="text-[10px] text-rose-600 mt-0.5 leading-tight">{duplicateWarningMsg}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Rating / Reviews
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                inputMode="decimal"
                value={reviewRating}
                onChange={(e) => setReviewRating(e.target.value)}
                placeholder="4.7"
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-center focus:outline-none focus:border-blue-500"
                title="Điểm sao (0.0 - 5.0)"
              />
              <input
                type="number"
                min={0}
                value={reviewCount}
                onChange={(e) => setReviewCount(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-center focus:outline-none focus:border-blue-500"
                title="Số lượng đánh giá"
              />
            </div>
          </div>
        </div>

        {/* Hàng 3: Owner 1 + nút + Thêm Owner */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Owner Name
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="VD: Nguyen Van A"
                  className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Owner Phone</span>
                <div className="flex items-center gap-1.5">
                  {ownerPhoneCheckStatus === 'duplicate' && (
                    <span className="text-[10px] text-rose-600 font-semibold">Trùng</span>
                  )}
                  <button
                    type="button"
                    onClick={handleAddExtraOwner}
                    className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                    title="Thêm thông tin cho Owner 2, 3, 4..."
                  >
                    <Plus className="w-3 h-3" />
                    <span>Thêm Owner</span>
                  </button>
                </div>
              </label>
              <input
                type="text"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(formatUsPhoneNumber(e.target.value))}
                placeholder="(xxx) xxx-xxxx"
                className={`w-full px-2.5 py-1.5 bg-white border rounded-lg text-xs font-mono focus:outline-none ${
                  ownerPhoneCheckStatus === 'duplicate'
                    ? 'border-rose-400'
                    : 'border-slate-200 focus:border-blue-500'
                }`}
              />
              {ownerPhoneCheckStatus === 'duplicate' && duplicateOwnerWarningMsg && (
                <p className="text-[10px] text-rose-600 mt-0.5 leading-tight">
                  {duplicateOwnerWarningMsg}
                </p>
              )}
            </div>
          </div>

          {/* Danh sách nhập liệu động cho Owner 2, 3, 4, 5... */}
          {additionalOwners.map((owner, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700">Owner {idx + 2}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveExtraOwner(idx)}
                  className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 inline-flex items-center gap-0.5 cursor-pointer"
                  title={`Xóa Owner ${idx + 2}`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Xóa</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={owner.name || ''}
                  onChange={(e) => handleUpdateExtraOwner(idx, 'name', e.target.value)}
                  placeholder={`Owner ${idx + 2} Name`}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={owner.phone || ''}
                  onChange={(e) =>
                    handleUpdateExtraOwner(idx, 'phone', formatUsPhoneNumber(e.target.value))
                  }
                  placeholder="Owner Phone (xxx) xxx-xxxx"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500"
                />
                <input
                  type="email"
                  value={owner.email || ''}
                  onChange={(e) => handleUpdateExtraOwner(idx, 'email', e.target.value)}
                  placeholder="Email"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
                <input
                  type="url"
                  value={owner.facebookUrl || ''}
                  onChange={(e) => handleUpdateExtraOwner(idx, 'facebookUrl', e.target.value)}
                  placeholder="Owner Facebook URL"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Hàng 4: Website + Email */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Website</label>
            <div className="relative">
              <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://nhahang.com"
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Email</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="owner@domain.com"
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Hàng 5: Facebook + Google Listing */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Share2 className="w-3 h-3 text-slate-400" />
              <span>Facebook</span>
            </label>
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://fb.com/..."
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Google Listing
            </label>
            <input
              type="url"
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Hàng 6: POS + OO / Delivery */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">POS</label>
            <PosSystemPicker value={posSystem} onChange={setPosSystem} />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              OO / Delivery
            </label>
            <OoDeliveryMultiPicker value={onlineOrdering} onChange={setOnlineOrdering} />
          </div>
        </div>

        {/* Hàng 7: Địa chỉ (Address) + Trạng thái (Mặc định New) */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Địa chỉ (Address)
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Số nhà, tên đường..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div ref={statusMenuRef} className="relative">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Trạng thái</label>
            <button
              type="button"
              onClick={() => setIsStatusMenuOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 hover:border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    activeStatusCfg?.dotColor || 'bg-slate-400'
                  }`}
                />
                <span className="truncate">{activeStatusCfg?.label}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {isStatusMenuOpen && (
              <div className="absolute left-0 right-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-lg py-1">
                {STATUS_OPTIONS.map((st) => {
                  const cfg = LEAD_STATUS_CONFIG[st];
                  const isCurrent = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatus(st);
                        setIsStatusMenuOpen(false);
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
        </div>

        {/* Hàng 8: Ô Note lớn luôn hiển thị rõ ràng */}
        <div className="pt-1">
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Ghi chú (Note)
          </label>
          <textarea
            rows={4}
            value={saleNote}
            onChange={(e) => setSaleNote(e.target.value)}
            placeholder="Nhập ghi chú về nhà hàng, tình hình trao đổi... (Ctrl + Enter để lưu)"
            className="w-full px-3 py-2 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-y min-h-[84px]"
          />
        </div>
      </div>
    </form>
  );
};

export default LeadCreateSidePanel;
