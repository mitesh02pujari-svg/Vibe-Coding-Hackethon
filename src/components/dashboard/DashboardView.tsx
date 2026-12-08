import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookCheck,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Plus,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { NavigationView, WeeklyTrendPoint } from '../../types/academic';
import { formatPercentage } from '../../lib/attendance/engine';
import { formatTime12h, getUpcomingLectures } from '../../lib/attendance/planner';
import { AttendanceProgressBar } from '../ui/AttendanceProgressBar';
import { AttendanceRing } from '../ui/AttendanceRing';
import { StatusText } from '../ui/StatusText';

interface DashboardViewProps {
  onNavigate: (view: NavigationView) => void;
  onSelectSubject: (subjectId: string) => void;
  onOpenAddSubject: () => void;
  onNotify: (msg: string) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

interface TrajectoryTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: WeeklyTrendPoint }>;
  threshold: number;
}

function TrajectoryTooltip({ active, payload, threshold }: TrajectoryTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const diff = point.cumulativePercentage - threshold;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <div className="font-semibold text-slate-900">{point.weekLabel}</div>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Cumulative</span>
          <span className="font-mono font-semibold tabular-nums text-[#4F46E5]">
            {point.cumulativePercentage.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Weekly rate</span>
          <span className="font-mono font-medium tabular-nums text-slate-700">
            {point.weeklyPercentage.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1 text-[11px] text-slate-500">
          <span>Logged</span>
          <span className="font-mono tabular-nums">
            {point.attended}/{point.conducted} ({diff >= 0 ? '+' : ''}
            {diff.toFixed(1)}% vs goal)
          </span>
        </div>
      </div>
    </div>
  );
}

export function DashboardView({
  onNavigate,
  onSelectSubject,
  onOpenAddSubject,
  onNotify,
}: DashboardViewProps) {
  const {
    state,
    summary,
    subjectMetricsMap,
    recommendations,
    weeklyTrends,
    recordAttendance,
  } = useCampusPulse();

  const { settings, subjects, schedule } = state;
  const threshold = settings.attendanceThreshold;

  const upcomingLectures = useMemo(
    () => getUpcomingLectures(schedule, subjects, new Date(), 5),
    [schedule, subjects]
  );

  const lowAttendanceAlerts = useMemo(
    () =>
      recommendations.filter(
        (rec) => rec.severity === 'critical' || rec.severity === 'at_risk'
      ),
    [recommendations]
  );

  const firstName = settings.studentName.split(' ')[0] || settings.studentName;

  const handleQuickMark = (
    subjectId: string,
    subjectCode: string,
    status: 'attended' | 'missed'
  ) => {
    const res = recordAttendance(subjectId, status);
    if (res.ok) {
      onNotify(
        status === 'attended'
          ? `Marked attended for ${subjectCode}.`
          : `Marked missed for ${subjectCode}.`
      );
    }
  };

  return (
    <div className="space-y-7">
      {/* Page Header & Academic Context */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            Week {settings.currentAcademicWeek} of {settings.totalSemesterWeeks} · {settings.semester} · {settings.collegeName}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-[28px] leading-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {summary.subjectsBelowThreshold > 0
              ? `${summary.subjectsBelowThreshold} ${summary.subjectsBelowThreshold === 1 ? 'subject is' : 'subjects are'} currently below your ${threshold}% attendance requirement.`
              : subjects.length > 0
                ? `All ${subjects.length} enrolled subjects currently meet your ${threshold}% attendance requirement.`
                : 'Add your semester subjects to begin tracking attendance and recovery targets.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddSubject}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Subject</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>Timetable</span>
          </button>
        </div>
      </section>

      {/* High-Visibility Low Attendance Alert Banner */}
      {lowAttendanceAlerts.length > 0 ? (
        <section
          aria-label="Low attendance alert"
          className="rounded-xl border border-red-200/90 bg-red-50/75 px-5 py-4"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-red-900">
                  {lowAttendanceAlerts.length}{' '}
                  {lowAttendanceAlerts.length === 1 ? 'subject requires' : 'subjects require'}{' '}
                  immediate attendance recovery
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-red-800/90">
                  {lowAttendanceAlerts.map((alert, index) => (
                    <span key={alert.id} className="inline-flex items-center gap-1.5">
                      {index > 0 ? (
                        <span className="text-red-300" aria-hidden="true">
                          ·
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onSelectSubject(alert.subjectId)}
                        className="font-semibold text-red-900 underline decoration-red-300 underline-offset-2 hover:decoration-red-700"
                      >
                        {alert.subjectCode}
                      </button>
                      <span className="font-mono tabular-nums">
                        {formatPercentage(alert.metrics.percentage)}
                      </span>
                      <span className="text-red-700">({alert.metrics.shortAction})</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 pl-11 md:pl-0">
              <button
                type="button"
                onClick={() => onSelectSubject(lowAttendanceAlerts[0].subjectId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-red-700 whitespace-nowrap"
              >
                <span>Inspect {lowAttendanceAlerts[0].subjectCode}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Primary KPI Grid: Featured Overall Gauge + 3 Summary Cards */}
      <section aria-label="Key attendance metrics" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Overall Attendance Card with Radial Ring */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:gap-6 lg:col-span-5">
          <div className="flex items-center gap-5">
            <AttendanceRing
              percentage={summary.overallPercentage}
              threshold={threshold}
              size={108}
              strokeWidth={9}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">Overall Attendance</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {summary.overallPercentage === null
                  ? 'No lectures recorded'
                  : summary.overallPercentage >= threshold
                    ? 'Meeting semester target'
                    : 'Below semester target'}
              </div>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {summary.overallPercentage === null
                  ? 'Log your first session to calculate aggregate rate.'
                  : summary.overallPercentage >= threshold
                    ? `+${(summary.overallPercentage - threshold).toFixed(1)}% above ${threshold}% threshold`
                    : `${Math.abs(summary.overallPercentage - threshold).toFixed(1)}% below ${threshold}% threshold`}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
                <span className="text-emerald-700">{summary.subjectsSafe} safe</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700">{summary.subjectsBorderline} borderline</span>
                <span aria-hidden="true">·</span>
                <span className={summary.subjectsBelowThreshold > 0 ? 'text-red-600' : 'text-slate-500'}>
                  {summary.subjectsBelowThreshold} below
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Secondary Metric Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Classes Attended</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <BookCheck className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {summary.totalAttended}
                </span>
                <span className="font-mono text-sm tabular-nums text-slate-400">
                  / {summary.totalConducted}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {summary.totalMissed} missed across {summary.subjectsCount}{' '}
                {summary.subjectsCount === 1 ? 'subject' : 'subjects'}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Below Threshold</span>
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  summary.subjectsBelowThreshold > 0
                    ? 'bg-red-50 text-red-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {summary.subjectsBelowThreshold > 0 ? (
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-2xl font-semibold tabular-nums ${
                    summary.subjectsBelowThreshold > 0 ? 'text-red-600' : 'text-emerald-600'
                  }`}
                >
                  {summary.subjectsBelowThreshold}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  of {summary.subjectsCount}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {summary.subjectsCritical > 0
                  ? `${summary.subjectsCritical} critical · ${summary.subjectsBorderline} borderline`
                  : summary.subjectsBorderline > 0
                    ? `${summary.subjectsBorderline} with zero cushion`
                    : 'All subjects on track'}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {summary.overallPercentage !== null && summary.overallPercentage < threshold
                  ? 'Recovery Needed'
                  : 'Absence Cushion'}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                {summary.overallPercentage !== null && summary.overallPercentage < threshold ? (
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {summary.overallPercentage === null
                    ? '—'
                    : summary.overallPercentage < threshold
                      ? summary.requiredOverallConsecutive === null
                        ? 'N/A'
                        : summary.requiredOverallConsecutive
                      : summary.maxOverallMissable}
                </span>
                <span className="text-xs text-slate-500">
                  {summary.overallPercentage === null
                    ? ''
                    : summary.overallPercentage < threshold
                      ? 'consecutive'
                      : 'missable'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {summary.overallPercentage === null
                  ? 'Available after first log'
                  : summary.overallPercentage < threshold
                    ? summary.requiredOverallConsecutive === null
                      ? '100% target unreachable'
                      : 'Needed to lift aggregate'
                    : 'Safe buffer before threshold'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Analytical Row: Trend Chart (8 cols) + Upcoming Classes (4 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Attendance Trajectory
              </h2>
              <p className="text-xs text-slate-500">
                Cumulative vs. weekly rate against your {threshold}% target
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="hidden items-center gap-1.5 text-slate-600 sm:inline-flex">
                <span className="h-2 w-2 rounded-full bg-[#4F46E5]" aria-hidden="true" />
                <span>Cumulative</span>
              </span>
              <span className="hidden items-center gap-1.5 text-slate-500 sm:inline-flex">
                <span className="h-0.5 w-3 border-t-2 border-dashed border-slate-400" aria-hidden="true" />
                <span>Weekly</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('insights')}
                className="inline-flex items-center gap-1 font-semibold text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap"
              >
                <span>Full Insights</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 p-5 sm:p-6">
            {weeklyTrends.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-lg bg-slate-50 text-center px-4">
                <p className="text-sm font-semibold text-slate-900">No trend data yet</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Log attended or missed lectures to visualize your weekly and cumulative trajectory.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={weeklyTrends}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="cpIndigoFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="weekLabel"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<TrajectoryTooltip threshold={threshold} />} />
                    <ReferenceLine
                      y={threshold}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      label={{
                        value: `${threshold}% goal`,
                        position: 'insideTopRight',
                        fill: '#B45309',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativePercentage"
                      stroke="#4F46E5"
                      strokeWidth={2.25}
                      fill="url(#cpIndigoFill)"
                      activeDot={{ r: 4, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 2 }}
                      name="cumulativePercentage"
                    />
                    <Area
                      type="monotone"
                      dataKey="weeklyPercentage"
                      stroke="#94A3B8"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      fill="none"
                      activeDot={{ r: 3.5, fill: '#64748B', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      name="weeklyPercentage"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Classes */}
        <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Upcoming Classes</h2>
              <p className="text-xs text-slate-500">Next scheduled sessions</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap"
            >
              Manage
            </button>
          </div>

          {upcomingLectures.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">No classes scheduled</p>
              <p className="mt-1 text-xs text-slate-500">
                Add slots in the Weekly Planner to see your upcoming timetable here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Open Planner
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingLectures.map((item, idx) => {
                const metrics = subjectMetricsMap.get(item.subject.id);
                const needsAttention =
                  metrics &&
                  (metrics.status === 'critical' ||
                    metrics.status === 'at_risk' ||
                    metrics.status === 'borderline');
                return (
                  <li
                    key={item.slot.id}
                    className={`px-5 py-3.5 transition-colors hover:bg-slate-50/80 ${
                      idx === 0 ? 'bg-[#EEF2FF]/45' : ''
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(item.subject.id)}
                        className="truncate text-left text-sm font-semibold text-slate-900 hover:text-[#4F46E5]"
                      >
                        {item.subject.name}
                      </button>
                      <span
                        className={`shrink-0 text-xs font-medium whitespace-nowrap ${
                          idx === 0 ? 'text-[#4338CA] font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {idx === 0 ? `Next · ${item.relativeLabel}` : item.relativeLabel}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">
                        {formatTime12h(item.slot.startTime)}–{formatTime12h(item.slot.endTime)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.slot.room}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.slot.type}</span>
                    </div>
                    {needsAttention && metrics ? (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <StatusText status={metrics.status} label={metrics.statusLabel} />
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600">{metrics.shortAction}</span>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Subject-Wise Attendance Overview Table */}
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Subject-Wise Attendance</h2>
            <p className="text-xs text-slate-500">
              Select any course for history and what-if simulation, or log a class directly
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap"
          >
            <span>Manage All Subjects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {subjects.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-900">No subjects added yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Add your courses to calculate attendance percentages and recovery requirements.
            </p>
            <button
              type="button"
              onClick={onOpenAddSubject}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Subject</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-4 py-3 text-right">Attended</th>
                  <th className="px-4 py-3 text-right">Progress ({threshold}% goal)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action Outlook</th>
                  <th className="px-6 py-3 text-right">Quick Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjects.map((subject) => {
                  const metrics = subjectMetricsMap.get(subject.id)!;
                  const isBelow = metrics.status === 'critical' || metrics.status === 'at_risk';
                  return (
                    <tr
                      key={subject.id}
                      className={`transition-colors hover:bg-slate-50/90 ${
                        isBelow ? 'bg-red-50/20' : ''
                      }`}
                    >
                      <td className="px-6 py-3.5">
                        <button
                          type="button"
                          onClick={() => onSelectSubject(subject.id)}
                          className="group text-left"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-[#4F46E5]">
                            {subject.name}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            <span className="font-mono">{subject.code}</span> · {subject.faculty}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600">
                        {subject.attended} / {subject.conducted}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                            {formatPercentage(metrics.percentage)}
                          </span>
                          <AttendanceProgressBar
                            percentage={metrics.percentage}
                            threshold={threshold}
                            status={metrics.status}
                            heightClass="h-1.5"
                            className="w-28"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText status={metrics.status} label={metrics.statusLabel} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {metrics.shortAction}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickMark(subject.id, subject.code, 'attended')}
                            title={`Mark attended for ${subject.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 whitespace-nowrap"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Present</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickMark(subject.id, subject.code, 'missed')}
                            title={`Mark missed for ${subject.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:border-red-300 hover:bg-red-50 whitespace-nowrap"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Missed</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Academic Risk & Recovery Recommendations */}
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Academic Risk &amp; Recovery Recommendations
            </h2>
            <p className="text-xs text-slate-500">
              Prioritized from live attendance counts and your {threshold}% threshold
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {recommendations.length} {recommendations.length === 1 ? 'advisory' : 'advisories'}
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            Add subjects to receive personalized recovery plans and absence margin advisories.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recommendations.map((rec) => (
              <li
                key={rec.id}
                className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <StatusText status={rec.severity} label={rec.category} />
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-500">{rec.subjectCode}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {rec.metrics.attended}/{rec.metrics.conducted}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{rec.title}</h3>
                  <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {rec.detail}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(rec.subjectId)}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-[#EEF2FF]/60 hover:text-[#4338CA] whitespace-nowrap"
                  >
                    Simulate &amp; Inspect
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
