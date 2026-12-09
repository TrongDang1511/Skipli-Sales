/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/hooks/usePinnedLeads.ts
 * VAI TRÒ: Ghim các nhà hàng ưu tiên (Hot / cần xử lý trong ngày) lên đầu bảng
 *          Đồng bộ tức thì giữa LeadDataTable, AdminLeadDataTable và LeadPowerWorkspace
 * ==============================================================================
 */

import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'skipli_pinned_lead_ids_v1';
const SYNC_EVENT = 'skipli-pinned-leads-updated';

function readPinnedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function usePinnedLeads() {
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => readPinnedIds());

  useEffect(() => {
    const handleSync = () => {
      setPinnedIds(readPinnedIds());
    };
    window.addEventListener(SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const togglePinLead = useCallback((leadId: string) => {
    const current = readPinnedIds();
    const exists = current.includes(leadId);
    const next = exists ? current.filter((id) => id !== leadId) : [leadId, ...current];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
    setPinnedIds(next);
    window.dispatchEvent(new Event(SYNC_EVENT));
    return !exists;
  }, []);

  const isLeadPinned = useCallback(
    (leadId: string) => pinnedIds.includes(leadId),
    [pinnedIds]
  );

  return { pinnedIds, togglePinLead, isLeadPinned };
}
