import React, { useState, useCallback, useEffect, useRef } from 'react';

export function useResizableColumns(
  storageKey: string,
  defaultWidths: Record<string, number>
) {
  const [widths, setWidths] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? { ...defaultWidths, ...JSON.parse(saved) } : defaultWidths;
    } catch {
      return defaultWidths;
    }
  });

  const resizingRef = useRef<{
    colKey: string;
    startX: number;
    startWidth: number;
  } | null>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizingRef.current) return;
      const { colKey, startX, startWidth } = resizingRef.current;
      const nextWidth = Math.max(55, Math.min(540, startWidth + (e.clientX - startX)));
      setWidths((prev) => ({ ...prev, [colKey]: nextWidth }));
    };

    const handleMouseUp = () => {
      if (!resizingRef.current) return;
      resizingRef.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setWidths((latest) => {
        try {
          localStorage.setItem(storageKey, JSON.stringify(latest));
        } catch {
          // Ignore storage quota errors
        }
        return latest;
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [storageKey]);

  const startResize = useCallback(
    (colKey: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      resizingRef.current = {
        colKey,
        startX: e.clientX,
        startWidth: widths[colKey] || defaultWidths[colKey] || 120,
      };
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    [widths, defaultWidths]
  );

  // Tự động cộng dồn tọa độ left (px) cho các cột ghim bên trái
  const getStickyLeft = useCallback(
    (orderedPinnedKeys: string[], targetKey: string): number => {
      let offset = 0;
      for (const k of orderedPinnedKeys) {
        if (k === targetKey) break;
        offset += widths[k] || defaultWidths[k] || 120;
      }
      return offset;
    },
    [widths, defaultWidths]
  );

  const totalWidth = Object.keys(defaultWidths).reduce(
    (sum, k) => sum + (widths[k] || defaultWidths[k] || 120),
    0
  );

  return { widths, startResize, getStickyLeft, totalWidth };
}
