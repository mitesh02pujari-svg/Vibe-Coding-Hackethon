import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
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
  { id: 'planner', label: 'Weekly Planner', icon: CalendarDays },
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

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#0F172A] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col bg-[#0F172A] text-[#E2E8F0]">
        <div className="flex h-16 items-center px-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="text-left text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            CampusPulse
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white/12 text-white'
                    : 'text-[#CBD5E1] hover:bg-white/6 hover:text-white'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 opacity-85" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'subjects' && summary.subjectsBelowThreshold > 0 ? (
                  <span className="font-mono text-xs tabular-nums text-[#FCD34D]">
                    {summary.subjectsBelowThreshold}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-6 py-4">
          <div className="text-[11px] font-medium tracking-wide text-[#94A3B8]">
            DEMO ACCOUNT · Sample Data
          </div>
          <div className="mt-1.5 text-sm font-medium text-white truncate">
            {state.settings.studentName}
          </div>
          <div className="mt-0.5 text-xs text-[#94A3B8] truncate">
            {state.settings.semester} · Target {state.settings.attendanceThreshold}%
          </div>
          <div className="mt-1 text-xs text-[#64748B] truncate" title={state.settings.collegeName}>
            {state.settings.collegeName}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#0F172A]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-[#0F172A] text-[#E2E8F0] shadow-xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
              <span className="text-lg font-semibold tracking-tight text-white">
                CampusPulse
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#CBD5E1] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-white/12 text-white'
                        : 'text-[#CBD5E1] hover:bg-white/6 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'subjects' && summary.subjectsBelowThreshold > 0 ? (
                      <span className="font-mono text-xs tabular-nums text-[#FCD34D]">
                        {summary.subjectsBelowThreshold}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-white/10 px-5 py-4">
              <div className="text-[11px] font-medium tracking-wide text-[#94A3B8]">
                DEMO ACCOUNT · Sample Data
              </div>
              <div className="mt-1.5 text-sm font-medium text-white truncate">
                {state.settings.studentName}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8] truncate">
                {state.settings.semester} · Target {state.settings.attendanceThreshold}%
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#E5E4DF] bg-[#F8F7F4]/95 px-4 backdrop-blur-xs sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E4DF] bg-white text-[#0F172A] hover:bg-[#F3F2EE] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#64748B] sm:inline whitespace-nowrap">
                CampusPulse
              </span>
              <span className="hidden text-[#CBD5E1] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#0F172A] truncate">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenQuickLog}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Attendance</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>

      {/* Subtle Action Toast */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 flex max-w-md items-center gap-3 rounded-md border border-[#0F172A]/15 bg-[#0F172A] px-4 py-2.5 text-sm text-white shadow-md"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Dismiss message"
            className="text-[#94A3B8] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
