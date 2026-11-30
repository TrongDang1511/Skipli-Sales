import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DashboardPeriod } from '../../types/lead.types';

export type KpiTone = 'navy' | 'sky' | 'emerald' | 'rose' | 'amber' | 'slate';

interface KpiMetricCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  /** 'navy' tạo Anchor Card Deep Navy đồng bộ trực tiếp với màn hình Login */
  tone?: KpiTone;
  active?: boolean;
  onClick?: () => void;
  title?: string;
  footerSlot?: React.ReactNode;
}

interface ToneVisualConfig {
  card: string;
  label: string;
  value: string;
  subtext: string;
  topBar?: string;
  hasGlow?: boolean;
}

const KPI_TONE_STYLES: Record<KpiTone, ToneVisualConfig> = {
  navy: {
    card: 'border-[#0D3263] bg-gradient-to-br from-[#071E3D] via-[#0A2952] to-[#0C4A6E] text-white shadow-md shadow-[#071E3D]/15',
    label: 'text-sky-300/90',
    value: 'text-white',
    subtext: 'text-slate-300',
    hasGlow: true,
  },
  sky: {
    card: 'bg-white shadow-xs',
    label: 'text-slate-400',
    value: 'text-sky-700',
    subtext: 'text-slate-500',
    topBar: 'bg-sky-600',
  },
  emerald: {
    card: 'bg-white shadow-xs',
    label: 'text-slate-400',
    value: 'text-emerald-600',
    subtext: 'text-slate-500',
    topBar: 'bg-emerald-500',
  },
  rose: {
    card: 'bg-white shadow-xs',
    label: 'text-slate-400',
    value: 'text-rose-600',
    subtext: 'text-slate-500',
    topBar: 'bg-rose-500',
  },
  amber: {
    card: 'bg-white shadow-xs',
    label: 'text-slate-400',
    value: 'text-amber-600',
    subtext: 'text-slate-500',
    topBar: 'bg-amber-500',
  },
  slate: {
    card: 'bg-white shadow-xs',
    label: 'text-slate-400',
    value: 'text-[#071E3D]',
    subtext: 'text-slate-500',
    topBar: 'bg-slate-400',
  },
};

export const KpiMetricCard: React.FC<KpiMetricCardProps> = ({
  label,
  value,
  subtext,
  tone = 'slate',
  active = false,
  onClick,
  title,
  footerSlot,
}) => {
  const styles = KPI_TONE_STYLES[tone];
  const borderClass =
    tone === 'navy'
      ? ''
      : active
        ? 'border-sky-500 ring-2 ring-sky-500/15'
        : 'border-slate-200/90 hover:border-slate-300';
  const clickableClass = onClick
    ? 'cursor-pointer hover:-translate-y-0.5 transition-all select-none'
    : '';

  return (
    <Card
      onClick={onClick}
      title={title}
      className={`relative overflow-hidden rounded-2xl transition-all ${styles.card} ${borderClass} ${clickableClass}`}
    >
      {styles.topBar && <div className={`h-1 w-full ${styles.topBar}`} />}
      {styles.hasGlow && (
        <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />
      )}

      <CardContent className="relative z-10 p-5 flex flex-col justify-between h-full gap-2">
        <div>
          <span
            className={`text-[11px] font-bold uppercase tracking-wider block ${styles.label}`}
          >
            {label}
          </span>
          <div
            className={`text-2xl sm:text-[28px] font-black tracking-tight tabular-nums mt-1.5 ${styles.value}`}
          >
            {value}
          </div>
          {subtext && (
            <div className={`text-[11px] font-medium mt-1 ${styles.subtext}`}>
              {subtext}
            </div>
          )}
        </div>
        {footerSlot}
      </CardContent>
    </Card>
  );
};

const PERIOD_OPTIONS: ReadonlyArray<{ value: DashboardPeriod; label: string }> = [
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: 'all', label: 'Tất cả' },
];

/** Thanh chuyển kỳ thống kê & nút làm mới dùng chung cho 2 trang Dashboard */
export const PeriodFilterBar: React.FC<{
  period: DashboardPeriod;
  onPeriodChange: (period: DashboardPeriod) => void;
  onRefresh: () => void;
  isLoading: boolean;
}> = ({ period, onPeriodChange, onRefresh, isLoading }) => (
  <>
    <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
      {PERIOD_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onPeriodChange(opt.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            period === opt.value
              ? 'bg-[#071E3D] text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>

    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onRefresh}
      disabled={isLoading}
      className="rounded-xl border-slate-200 bg-white text-xs font-bold gap-1.5 h-9"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
      <span>Làm mới</span>
    </Button>
  </>
);
