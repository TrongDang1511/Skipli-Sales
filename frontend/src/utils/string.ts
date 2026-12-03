/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/utils/string.ts
 * VAI TRÒ: Các hàm tiện ích xử lý chuỗi hiển thị UI (Avatar Initials...)
 * ==============================================================================
 */

/**
 * Trích 1-2 chữ cái đầu từ Họ Tên để hiển thị trong Avatar tròn.
 * VD: "Trần Văn An" -> "TA", "John" -> "JO", "" -> fallback
 */
export function getInitials(fullName?: string | null, fallback = '--'): string {
  const clean = (fullName || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
