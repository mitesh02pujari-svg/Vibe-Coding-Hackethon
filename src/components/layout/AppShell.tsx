import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { NavigationView } from '../../types/academic';

interface AppShellProps {
  activeView: NavigationView;
  onNavigate: (view: NavigationView) => void;
  onOpenQuickLog: () => void;
  toastMessage: string | null;
  onDismissToast: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavigationView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'planner', label: 'Planner', icon: CalendarDays },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const VIEW_TITLES: Record<NavigationView, string> = {
  dashboard: 'Dashboard',
  subjects: 'Subjects',
  planner: 'Weekly Planner',
  insights: 'Insights',
  settings: 'Settings',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  activeView,
  onNavigate,
  onOpenQuickLog,
  toastMessage,
  onDismissToast,
  children,
}: AppShellProps) {
  const { state, summary } = useCampusPulse();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectNav = (view: NavigationView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const initials = getInitials(state.settings.studentName);

  const renderNavLinks = () => (
    <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectNav(item.id)}
            className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#EEF2FF] font-semibold text-[#4338CA]'
                : 'font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
            aria-current={active ? 'page' : undefined}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  active ? 'text-[#4F46E5]' : 'text-slate-400 group-hover:text-slate-600'
                }`}
              />
              <span>{item.label}</span>
            </span>
            {item.id === 'subjects' && summary.subjectsBelowThreshold > 0 ? (
              <span
                className="font-mono text-xs font-semibold tabular-nums text-[#DC2626]"
                title={`${summary.subjectsBelowThreshold} below target`}
              >
                {summary.subjectsBelowThreshold}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );

  const renderAccountFooter = () => (
    <div className="border-t border-slate-200/80 px-4 py-4">
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-xs font-semibold text-[#4338CA]"
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-slate-900">
            {state.settings.studentName}
          </div>
          <div className="truncate text-xs text-slate-500 tabular-nums">
            {state.settings.semester} · Target {state.settings.attendanceThreshold}%
          </div>
        </div>
      </div>
      <div
        className="mt-2.5 truncate text-xs text-slate-500"
        title={state.settings.collegeName}
      >
        {state.settings.collegeName}
      </div>
      <div className="mt-1 text-[11px] font-medium text-slate-400">
        Demo account · Sample data
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col border-r border-slate-200/80 bg-white">
        <div className="flex h-14 items-center px-5 border-b border-slate-200/80">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:rounded-md"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-xs">
              <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900">
              CampusPulse
            </span>
          </button>
        </div>

        {renderNavLinks()}
        {renderAccountFooter()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200/80 px-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                  <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="font-display text-base font-bold tracking-tight text-slate-900">
                  CampusPulse
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderNavLinks()}
            {renderAccountFooter()}
          </div>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden font-medium text-slate-400 sm:inline whitespace-nowrap">
                CampusPulse
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenQuickLog}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA] active:scale-[0.99] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Attendance</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>

      {/* Subtle Action Toast */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 flex max-w-md items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="leading-snug">{toastMessage}</span>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Dismiss message"
            className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
