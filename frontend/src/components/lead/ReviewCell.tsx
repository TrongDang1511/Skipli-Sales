/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/components/lead/ReviewCell.tsx
 * VAI TRÒ: Ô Review # trên bảng Excel — hiển thị ★ 4.7 / 18 + ngày cập nhật
 *          Cho phép click thẳng vào phần Điểm sao hoặc Số review để chọn/sửa ngay
 * ==============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { Star } from 'lucide-react';
import { formatUsReviewRating, parseUsReviewRating } from '../../utils/review';

interface ReviewCellProps {
  reviewRating?: number | null;
  reviewCount?: number;
  reviewUpdatedAt?: string | null;
  onSave: (updates: { reviewRating: number | null; reviewCount: number }) => Promise<void> | void;
}

const RATING_PRESETS = ['5.0', '4.8', '4.7', '4.5', '4.3', '4.0', '3.5'];

export const ReviewCell: React.FC<ReviewCellProps> = ({
  reviewRating,
  reviewCount = 0,
  reviewUpdatedAt,
  onSave,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [focusTarget, setFocusTarget] = useState<'rating' | 'count'>('rating');
  const [ratingInput, setRatingInput] = useState(formatUsReviewRating(reviewRating));
  const [countInput, setCountInput] = useState(String(reviewCount ?? 0));

  const ratingInputRef = useRef<HTMLInputElement>(null);
  const countInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setRatingInput(formatUsReviewRating(reviewRating));
      setCountInput(String(reviewCount ?? 0));
    }
  }, [reviewRating, reviewCount, isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    const targetRef = focusTarget === 'count' ? countInputRef.current : ratingInputRef.current;
    targetRef?.focus();
    targetRef?.select();
  }, [isEditing, focusTarget]);

  const handleOpen = (e: React.MouseEvent, target: 'rating' | 'count') => {
    e.stopPropagation();
    setRatingInput(formatUsReviewRating(reviewRating));
    setCountInput(String(reviewCount ?? 0));
    setFocusTarget(target);
    setIsEditing(true);
  };

  const handleCommit = async () => {
    const nextRating = parseUsReviewRating(ratingInput);
    const nextCount = Math.max(0, Number.parseInt(countInput || '0', 10) || 0);
    setIsEditing(false);
    if (nextRating !== (reviewRating ?? null) || nextCount !== (reviewCount ?? 0)) {
      await onSave({ reviewRating: nextRating, reviewCount: nextCount });
    }
  };

  if (isEditing) {
    return (
      <div
        className="flex flex-col items-center gap-1"
        onClick={(e) => e.stopPropagation()}
        onBlur={(e) => {
          // Chỉ lưu khi focus rời hẳn khỏi cụm 2 ô input
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            handleCommit();
          }
        }}
      >
        <div className="flex items-center gap-1 justify-center">
          <input
            ref={ratingInputRef}
            type="text"
            inputMode="decimal"
            list="skipli-rating-presets"
            value={ratingInput}
            onChange={(e) => setRatingInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCommit();
              if (e.key === 'Escape') setIsEditing(false);
            }}
            placeholder="4.7"
            title="Chọn hoặc nhập điểm sao trung bình (0.0 - 5.0, chuẩn dấu chấm Mỹ)"
            className="w-12 px-1 py-0.5 text-[11px] font-mono text-center bg-white border border-sky-500 rounded focus:outline-none focus:ring-1 focus:ring-sky-400"
          />
          <span className="text-slate-400 text-[11px]">/</span>
          <input
            ref={countInputRef}
            type="number"
            min={0}
            value={countInput}
            onChange={(e) => setCountInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCommit();
              if (e.key === 'Escape') setIsEditing(false);
            }}
            title="Nhập tổng số lượt review"
            className="w-12 px-1 py-0.5 text-[11px] font-mono text-center bg-white border border-sky-500 rounded focus:outline-none focus:ring-1 focus:ring-sky-400"
          />
        </div>
        <datalist id="skipli-rating-presets">
          {RATING_PRESETS.map((val) => (
            <option key={val} value={val} />
          ))}
        </datalist>
      </div>
    );
  }

  const formattedRating = formatUsReviewRating(reviewRating);

  return (
    <div
      onClick={(e) => handleOpen(e, 'rating')}
      title="Nhấp để chọn/sửa Điểm sao trung bình và Số lượt review"
      className="w-full text-center cursor-pointer rounded px-1 py-0.5 hover:bg-sky-50/80 transition-colors"
    >
      <div className="inline-flex items-center justify-center gap-1 font-mono font-semibold text-slate-800 text-xs">
        <button
          type="button"
          onClick={(e) => handleOpen(e, 'rating')}
          className="inline-flex items-center gap-0.5 px-1 rounded hover:bg-amber-100/70 transition-colors cursor-pointer"
          title="Sửa điểm sao trung bình (VD: 4.7)"
        >
          <Star
            className={`w-3 h-3 shrink-0 ${
              formattedRating ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
            }`}
          />
          <span className={formattedRating ? 'text-slate-800' : 'text-slate-400'}>
            {formattedRating || '—'}
          </span>
        </button>
        <span className="text-slate-400">/</span>
        <button
          type="button"
          onClick={(e) => handleOpen(e, 'count')}
          className="px-1 rounded hover:bg-sky-100/80 text-slate-800 transition-colors cursor-pointer"
          title="Sửa số lượt review"
        >
          {Math.max(0, reviewCount ?? 0)}
        </button>
      </div>
      {reviewUpdatedAt && (
        <div className="text-[10px] font-mono text-slate-400 leading-tight mt-0.5">
          {reviewUpdatedAt}
        </div>
      )}
    </div>
  );
};

export default ReviewCell;
