import { useState, useCallback, useMemo } from 'react';

/**
 * Hook quản lý danh sách cột được khóa cứng (sticky left) tùy biến theo người dùng,
 * lưu trực tiếp vào localStorage và tự động tính tọa độ left + bóng phân tách cột cuối.
 */
export function usePinnedColumns(
  storageKey: string,
  defaultPinnedKeys: string[],
  orderedColumnKeys: string[],
  widths: Record<string, number>,
  defaultWidths: Record<string, number>,
  alwaysPinnedKeys: string[] = []
) {
  const [pinnedKeys, setPinnedKeys] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((k) => typeof k === 'string');
        }
      }
    } catch {
      // Ignore storage errors
    }
    return defaultPinnedKeys;
  });

  const togglePin = useCallback(
    (colKey: string) => {
      if (alwaysPinnedKeys.includes(colKey)) return;
      setPinnedKeys((prev) => {
        const exists = prev.includes(colKey);
        const next = exists ? prev.filter((k) => k !== colKey) : [...prev, colKey];
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey, alwaysPinnedKeys]
  );

  const orderedPinnedKeys = useMemo(
    () =>
      orderedColumnKeys.filter(
        (k) => alwaysPinnedKeys.includes(k) || pinnedKeys.includes(k)
      ),
    [orderedColumnKeys, alwaysPinnedKeys, pinnedKeys]
  );

  const lastPinnedKey =
    orderedPinnedKeys.length > 0 ? orderedPinnedKeys[orderedPinnedKeys.length - 1] : null;

  const isPinned = useCallback(
    (colKey: string) => orderedPinnedKeys.includes(colKey),
    [orderedPinnedKeys]
  );

  const getStickyLeft = useCallback(
    (colKey: string): number | undefined => {
      if (!orderedPinnedKeys.includes(colKey)) return undefined;
      let offset = 0;
      for (const k of orderedPinnedKeys) {
        if (k === colKey) break;
        offset += widths[k] || defaultWidths[k] || 120;
      }
      return offset;
    },
    [orderedPinnedKeys, widths, defaultWidths]
  );

  const getCellPinProps = useCallback(
    (colKey: string, stickyBg: string) => {
      const left = getStickyLeft(colKey);
      if (left === undefined) {
        return {
          style: undefined,
          pinClass: 'border-r border-slate-200/80',
        };
      }
      const isLast = colKey === lastPinnedKey;
      return {
        style: { left },
        pinClass: `sticky z-10 ${stickyBg} ${
          isLast
            ? 'border-r border-slate-300/90 shadow-[3px_0_6px_-2px_rgba(15,23,42,0.12)]'
            : 'border-r border-slate-200/80'
        }`,
      };
    },
    [getStickyLeft, lastPinnedKey]
  );

  return {
    pinnedKeys,
    togglePin,
    isPinned,
    lastPinnedKey,
    getStickyLeft,
    getCellPinProps,
  };
}
