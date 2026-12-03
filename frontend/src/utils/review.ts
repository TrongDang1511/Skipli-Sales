/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/utils/review.ts
 * VAI TRÒ: Chuẩn hóa & Định dạng Điểm sao / Số lượng review chuẩn dấu chấm Mỹ (en-US)
 * ==============================================================================
 */

/**
 * Parse chuỗi điểm sao nhập vào (chấp nhận cả "4,7" và "4.7") thành số 0.0 - 5.0
 */
export function parseUsReviewRating(raw: string): number | null {
  const cleaned = raw.replace(',', '.').trim();
  if (!cleaned) return null;
  const parsed = Number.parseFloat(cleaned);
  if (Number.isNaN(parsed)) return null;
  const clamped = Math.min(5, Math.max(0, parsed));
  return Math.round(clamped * 10) / 10;
}

/**
 * Hiển thị điểm sao luôn dùng dấu chấm chuẩn Mỹ (en-US), VD: "4.7" (không bao giờ ra "4,7")
 */
export function formatUsReviewRating(rating?: number | null): string {
  if (rating === null || rating === undefined || Number.isNaN(rating)) return '';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating);
}

/**
 * Hiển thị gộp "Điểm sao / Số lượng review" chuẩn Mỹ:
 * - Có cả 2: "4.7 / 18"
 * - Chưa có điểm sao: "— / 18" (luôn giữ rõ 2 vế để người dùng biết có thể nhập/sửa điểm sao)
 */
export function formatReviewDisplay(rating?: number | null, count?: number | null): string {
  const safeCount = Math.max(0, count ?? 0);
  const formattedRating = formatUsReviewRating(rating);
  if (formattedRating) {
    return `${formattedRating} / ${safeCount}`;
  }
  return `— / ${safeCount}`;
}
