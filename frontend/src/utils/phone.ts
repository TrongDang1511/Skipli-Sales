/**
 * Tự động định dạng số điện thoại Mỹ theo chuẩn (XXX) XXX-XXXX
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
