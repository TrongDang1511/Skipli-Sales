import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';

export type NavBadgeTone = 'neutral' | 'sky' | 'emerald' | 'dot';

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  isActive: boolean;
  badgeText?: string;
  badgeTone?: NavBadgeTone;
}

export interface NavGroupConfig {
  title: string;
  items: NavItemConfig[];
}

interface AppShellProps {
  workspaceLabel: string;
  homePath: string;
  navGroups: NavGroupConfig[];
  userDisplayName: string;
  userAvatarText: string;
  userRoleSubtitle: string;
  avatarTone?: 'navy' | 'sky';
  onLogout: () => void;
}

const INACTIVE_BADGE_CLASSES: Record<Exclude<NavBadgeTone, 'dot'>, string> = {
  neutral: 'bg-white/10 text-slate-200',
  sky: 'bg-sky-400/15 text-sky-200 border border-sky-400/20',
  emerald: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25',
};

const AVATAR_TONE_CLASSES: Record<'navy' | 'sky', string> = {
  navy: 'bg-white text-[#071E3D] border-white/40',
  sky: 'bg-sky-500 text-white border-sky-300/40',
};

const SidebarNavItem: React.FC<{
  item: NavItemConfig;
  collapsed?: boolean;
  onSelect: (path: string) => void;
}> = ({ item, collapsed = false, onSelect }) => {
  const Icon = item.icon;
  const inactiveTone =
    item.badgeTone && item.badgeTone !== 'dot' ? item.badgeTone : 'neutral';
  const badgeClass = item.isActive
    ? 'bg-sky-400/25 text-sky-100 border border-sky-300/30'
    : INACTIVE_BADGE_CLASSES[inactiveTone];

  return (
    <button
      type="button"
      title={collapsed ? item.label : undefined}
      onClick={() => onSelect(item.path)}
      className={`relative w-full flex items-center ${
        collapsed ? 'justify-center px-2.5' : 'justify-between px-3.5'
      } py-2.5 rounded-xl font-semibold transition-all cursor-pointer ${
        item.isActive
          ? 'bg-sky-500/20 text-white border border-sky-400/35 shadow-sm shadow-sky-950/40'
          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white border border-transparent'
      }`}
    >
      {item.isActive && (
        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-sky-400" />
      )}

      <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3 min-w-0'}`}>
        <Icon
          className={`w-4 h-4 shrink-0 ${item.isActive ? 'text-sky-300' : 'text-slate-400'}`}
        />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </div>

      {!collapsed && item.badgeTone === 'dot' && item.isActive && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
      )}

      {!collapsed && item.badgeText && (
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full font-bold tabular-nums shrink-0 ${badgeClass}`}
        >
          {item.badgeText}
        </span>
      )}
    </button>
  );
};

const SidebarPanel: React.FC<
  Omit<AppShellProps, 'avatarTone'> & {
    avatarTone: 'navy' | 'sky';
    collapsed?: boolean;
    onToggleCollapse?: () => void;
    onNavigate: (path: string) => void;
  }
> = ({
  workspaceLabel,
  homePath,
  navGroups,
  userDisplayName,
  userAvatarText,
  userRoleSubtitle,
  avatarTone,
  collapsed = false,
  onToggleCollapse,
  onLogout,
  onNavigate,
}) => (
  <div className="relative flex flex-col justify-between h-full bg-gradient-to-b from-[#071E3D] via-[#092347] to-[#0B2A52] text-slate-100 overflow-hidden">
    <div className="absolute -top-20 -left-20 w-56 h-56 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />
    <div className="absolute -bottom-24 -right-16 w-56 h-56 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

    <div className={`relative z-10 ${collapsed ? 'p-3 space-y-5' : 'p-5 space-y-6'}`}>
      <div
        className={`flex items-center ${
          collapsed ? 'flex-col gap-2.5 pb-3' : 'justify-between gap-2 pb-4'
        } border-b border-white/10`}
      >
        <button
          type="button"
          onClick={() => onNavigate(homePath)}
          title="Về trang chủ"
          className="flex items-center gap-2.5 text-left select-none cursor-pointer group min-w-0"
        >
          <img
            src="/Skipli_logo_white.png"
            alt="Skipli Sales Logo"
            className="h-8 w-auto object-contain shrink-0 transition-transform group-hover:scale-105"
          />
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-black text-white tracking-tight leading-none text-base">
                SKIPLI <span className="text-sky-400 font-extrabold">SALES</span>
              </div>
              <div className="text-[10px] text-slate-300/70 font-bold tracking-widest uppercase mt-1 truncate">
                {workspaceLabel}
              </div>
            </div>
          )}
        </button>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Mở rộng Sidebar' : 'Thu gọn Sidebar'}
            aria-label={collapsed ? 'Mở rộng Sidebar' : 'Thu gọn Sidebar'}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      <nav className="space-y-5 text-xs">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1.5">
            {!collapsed && (
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400/80 px-3 py-0.5">
                {group.title}
              </div>
            )}
            {group.items.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={collapsed}
                onSelect={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>
    </div>

    <div
      className={`relative z-10 ${
        collapsed ? 'p-2.5 mx-2 mb-3 flex-col' : 'p-3.5 m-4 justify-between'
      } rounded-2xl bg-white/[0.07] border border-white/10 backdrop-blur-sm flex items-center gap-2`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          title={collapsed ? `${userDisplayName} (${userRoleSubtitle})` : undefined}
          className={`w-8 h-8 rounded-full font-black text-xs flex items-center justify-center shrink-0 border ${AVATAR_TONE_CLASSES[avatarTone]}`}
        >
          {userAvatarText}
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">{userDisplayName}</div>
            <div className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate">{userRoleSubtitle}</span>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onLogout}
        title="Đăng xuất khỏi hệ thống"
        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  </div>
);

export const AppShell: React.FC<AppShellProps> = (props) => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('skipli_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('skipli_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  const avatarTone = props.avatarTone ?? 'sky';

  return (
    <div className="min-h-screen bg-[#EFF4F9] text-slate-800 flex flex-col lg:flex-row font-sans antialiased selection:bg-sky-200">
      <div className="lg:hidden bg-[#071E3D] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 border-b border-white/10">
        <button
          type="button"
          onClick={() => handleNavigate(props.homePath)}
          className="flex items-center gap-2 select-none"
        >
          <img
            src="/Skipli_logo_white.png"
            alt="Skipli Logo"
            className="h-6 w-auto object-contain"
          />
          <span className="font-black text-sm tracking-tight">
            SKIPLI <span className="text-sky-400">SALES</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Mở menu điều hướng"
          className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-white transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <aside
        className={`hidden lg:block ${
          isSidebarCollapsed ? 'w-[72px]' : 'w-64'
        } shrink-0 sticky top-0 h-screen z-30 border-r border-[#0B2D55] shadow-lg shadow-slate-900/10 transition-all duration-200`}
      >
        <SidebarPanel
          {...props}
          avatarTone={avatarTone}
          collapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          onNavigate={handleNavigate}
        />
      </aside>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-72 p-0 border-r border-[#0B2D55] bg-[#071E3D] [&>button]:z-30 [&>button]:text-white [&>button]:bg-white/10 [&>button]:hover:bg-white/20 [&>button]:rounded-lg [&>button]:p-1.5"
        >
          <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
          <SidebarPanel {...props} avatarTone={avatarTone} onNavigate={handleNavigate} />
        </SheetContent>
      </Sheet>

      <div className="relative flex-1 flex flex-col min-w-0">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-sky-500/[0.045] to-transparent" />
        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

interface PageHeaderProps {
  breadcrumbs: string[];
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  compact?: boolean;
}

/** Thanh tiêu đề chuẩn dùng chung cho toàn bộ các trang nội bộ */
export const PageHeader: React.FC<PageHeaderProps> = ({
  breadcrumbs,
  title,
  subtitle,
  actions,
  compact = false,
}) => (
  <header
    className={`bg-white/90 backdrop-blur-md border-b border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between lg:sticky lg:top-0 z-20 ${
      compact ? 'px-4 sm:px-5 py-2 gap-2' : 'px-6 sm:px-8 py-4 gap-4'
    }`}
  >
    <div className="min-w-0">
      <div
        className={`flex items-center gap-1.5 text-[11px] text-slate-400 font-medium flex-wrap ${
          compact ? 'mb-0.5' : 'mb-1'
        }`}
      >
        {breadcrumbs.map((crumb, idx) => {
          const isLast = idx === breadcrumbs.length - 1;
          return (
            <React.Fragment key={`${crumb}-${idx}`}>
              {idx > 0 && <span className="text-slate-300">/</span>}
              <span
                className={
                  isLast
                    ? 'text-sky-700 font-bold bg-sky-50 px-2 py-0.5 rounded-md'
                    : 'text-slate-500'
                }
              >
                {crumb}
              </span>
            </React.Fragment>
          );
        })}
      </div>

      <h1 className="text-xl sm:text-2xl font-black text-[#071E3D] tracking-tight leading-tight">
        {title}
      </h1>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5 font-medium">{subtitle}</p>}
    </div>

    {actions && (
      <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>
    )}
  </header>
);
