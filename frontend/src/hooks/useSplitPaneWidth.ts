import { useState, useEffect, useRef } from 'react';

/**
 * Hook quản lý kéo giãn độ rộng 2 khung Split View (Bảng trái % + Timeline phải)
 */
export function useSplitPaneWidth(defaultPercent = 74, minPercent = 45, maxPercent = 80) {
  const [leftWidthPercent, setLeftWidthPercent] = useState(defaultPercent);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const rawPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(maxPercent, Math.max(minPercent, rawPercent));
      setLeftWidthPercent(clamped);
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.style.cursor = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [minPercent, maxPercent]);

  const startDragging = () => {
    isDraggingRef.current = true;
    document.body.style.cursor = 'col-resize';
  };

  return { leftWidthPercent, setLeftWidthPercent, splitContainerRef, startDragging };
}
