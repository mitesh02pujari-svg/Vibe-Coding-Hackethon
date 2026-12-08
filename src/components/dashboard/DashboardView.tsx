import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Plus,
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
import type { NavigationView } from '../../types/academic';
import { formatPercentage } from '../../lib/attendance/engine';
import { formatTime12h, getUpcomingLectures } from '../../lib/attendance/planner';
import { getProgressBarColor, StatusText } from '../ui/StatusText';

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

  const firstName = settings.studentName.split(' ')[0] || settings.studentName;

  const handleQuickMark = (subjectId: string, subjectCode: string, status: 'attended' | 'missed') => {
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
    <div className="space-y-8">
      {/* Greeting & Academic Context */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            Week {settings.currentAcademicWeek} of {settings.totalSemesterWeeks} · {settings.semester} · {settings.collegeName}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#0F172A] sm:text-[28px] leading-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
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
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Subject</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE] whitespace-nowrap"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>View Timetable</span>
          </button>
        </div>
      </section>

      {/* Primary KPI Strip (Single Surface, Hairline Divided — No Nested Cards) */}
      <section
        aria-label="Key attendance metrics"
        className="grid grid-cols-1 divide-y divide-[#E5E4DF] rounded-lg border border-[#E5E4DF] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <div className="p-5 sm:border-b sm:border-[#E5E4DF] lg:border-b-0">
          <div className="text-xs font-medium text-[#64748B]">Overall Attendance</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
              {formatPercentage(summary.overallPercentage)}
            </span>
            <span className="text-xs text-[#64748B] tabular-nums">
              / {threshold}% goal
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569]">
            {summary.overallPercentage === null
              ? 'No lectures conducted yet'
              : summary.overallPercentage >= threshold
                ? `+${(summary.overallPercentage - threshold).toFixed(1)}% above minimum threshold`
                : `${Math.abs(summary.overallPercentage - threshold).toFixed(1)}% below minimum threshold`}
          </p>
        </div>

        <div className="p-5 sm:border-b sm:border-l sm:border-[#E5E4DF] lg:border-b-0 lg:border-l-0">
          <div className="text-xs font-medium text-[#64748B]">Classes Attended</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
              {summary.totalAttended}
            </span>
            <span className="font-mono text-sm tabular-nums text-[#64748B]">
              / {summary.totalConducted}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {summary.totalMissed} missed across {summary.subjectsCount} subjects
          </p>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#64748B]">Below Threshold</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`font-mono text-3xl font-semibold tabular-nums ${
                summary.subjectsBelowThreshold > 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
              }`}
            >
              {summary.subjectsBelowThreshold}
            </span>
            <span className="text-xs text-[#64748B] tabular-nums">
              of {summary.subjectsCount} subjects
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569]">
            {summary.subjectsCritical > 0
              ? `${summary.subjectsCritical} critical · ${summary.subjectsBorderline} on exact threshold`
              : summary.subjectsBorderline > 0
                ? `${summary.subjectsBorderline} on threshold with zero cushion`
                : 'No subjects in deficit'}
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-[#E5E4DF] lg:border-l-0">
          <div className="text-xs font-medium text-[#64748B]">
            {summary.overallPercentage !== null && summary.overallPercentage < threshold
              ? 'Overall Recovery Needed'
              : 'Overall Absence Cushion'}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
              {summary.overallPercentage === null
                ? '—'
                : summary.overallPercentage < threshold
                  ? summary.requiredOverallConsecutive === null
                    ? 'N/A'
                    : summary.requiredOverallConsecutive
                  : summary.maxOverallMissable}
            </span>
            <span className="text-xs text-[#64748B]">
              {summary.overallPercentage === null
                ? ''
                : summary.overallPercentage < threshold
                  ? 'consecutive classes'
                  : 'classes missable'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#475569]">
            {summary.overallPercentage === null
              ? 'Calculated after first logged class'
              : summary.overallPercentage < threshold
                ? summary.requiredOverallConsecutive === null
                  ? '100% target cannot be met after an absence'
                  : 'Combined classes required to lift aggregate'
                : 'Aggregate margin before dipping below target'}
          </p>
        </div>
      </section>

      {/* Main Analytical Row: Trend Chart (8 cols) + Upcoming Classes (4 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="flex flex-col rounded-lg border border-[#E5E4DF] bg-white lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E4DF] px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Attendance Trajectory
              </h2>
              <p className="text-xs text-[#64748B]">
                Cumulative and weekly attendance percentage from logged sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap"
            >
              <span>Full Insights</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 p-6">
            {weeklyTrends.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-[#0F172A]">No trend data yet</p>
                <p className="mt-1 max-w-xs text-xs text-[#64748B]">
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
                      <linearGradient id="cpCumulativeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0F766E" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#0F766E" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E4DF" vertical={false} />
                    <XAxis
                      dataKey="weekLabel"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={{ stroke: '#E5E4DF' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E4DF',
                        borderRadius: '6px',
                        fontSize: '12px',
                        color: '#0F172A',
                      }}
                      formatter={(value, name) => [
                        `${Number(value ?? 0).toFixed(1)}%`,
                        name === 'cumulativePercentage' ? 'Cumulative' : 'Weekly',
                      ]}
                    />
                    <ReferenceLine
                      y={threshold}
                      stroke="#B45309"
                      strokeDasharray="4 4"
                      label={{
                        value: `${threshold}% min`,
                        position: 'insideTopRight',
                        fill: '#B45309',
                        fontSize: 11,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativePercentage"
                      stroke="#0F766E"
                      strokeWidth={2}
                      fill="url(#cpCumulativeFill)"
                      name="cumulativePercentage"
                    />
                    <Area
                      type="monotone"
                      dataKey="weeklyPercentage"
                      stroke="#94A3B8"
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                      fill="none"
                      name="weeklyPercentage"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Classes */}
        <div className="flex flex-col rounded-lg border border-[#E5E4DF] bg-white lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E4DF] px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Upcoming Classes</h2>
              <p className="text-xs text-[#64748B]">Next scheduled sessions</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap"
            >
              Edit
            </button>
          </div>

          {upcomingLectures.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No classes scheduled</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add slots in the Weekly Planner to see your upcoming timetable here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="mt-3 rounded-md border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE]"
              >
                Open Weekly Planner
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E4DF]">
              {upcomingLectures.map((item, idx) => {
                const metrics = subjectMetricsMap.get(item.subject.id);
                const needsAttention =
                  metrics && (metrics.status === 'critical' || metrics.status === 'at_risk' || metrics.status === 'borderline');
                return (
                  <li
                    key={item.slot.id}
                    className={`px-5 py-3.5 ${idx === 0 ? 'bg-[#F8F7F4]/70' : ''}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(item.subject.id)}
                        className="text-left text-sm font-medium text-[#0F172A] hover:text-[#0F766E] truncate"
                      >
                        {item.subject.name}
                      </button>
                      <span className="shrink-0 text-xs font-medium text-[#475569] whitespace-nowrap">
                        {idx === 0 ? `Next · ${item.relativeLabel}` : item.relativeLabel}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                      <span className="font-mono tabular-nums">
                        {formatTime12h(item.slot.startTime)}–{formatTime12h(item.slot.endTime)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.slot.room}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.slot.type}</span>
                    </div>
                    {needsAttention && metrics ? (
                      <div className="mt-1.5 flex items-center gap-2 text-xs">
                        <StatusText status={metrics.status} label={metrics.statusLabel} />
                        <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="text-[#475569]">{metrics.shortAction}</span>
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
      <section className="rounded-lg border border-[#E5E4DF] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E4DF] px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Subject-Wise Attendance</h2>
            <p className="text-xs text-[#64748B]">
              Click any subject for attendance history and simulator, or log a class directly
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap"
          >
            <span>Manage All Subjects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {subjects.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No subjects added yet</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Add your courses to calculate attendance percentages and recovery requirements.
            </p>
            <button
              type="button"
              onClick={onOpenAddSubject}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Subject</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E4DF] bg-[#F8F7F4]/60 text-xs font-medium text-[#64748B]">
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-4 py-3 text-right">Attended</th>
                  <th className="px-4 py-3 text-right">Attendance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action Outlook</th>
                  <th className="px-6 py-3 text-right">Quick Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E4DF]">
                {subjects.map((subject) => {
                  const metrics = subjectMetricsMap.get(subject.id)!;
                  const pctWidth = Math.min(100, Math.max(0, metrics.percentage ?? 0));
                  return (
                    <tr
                      key={subject.id}
                      className="hover:bg-[#F8F7F4]/70 transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <button
                          type="button"
                          onClick={() => onSelectSubject(subject.id)}
                          className="text-left group"
                        >
                          <div className="font-medium text-[#0F172A] group-hover:text-[#0F766E]">
                            {subject.name}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {subject.code} · {subject.faculty}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#475569]">
                        {subject.attended} / {subject.conducted}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                            {formatPercentage(metrics.percentage)}
                          </span>
                          <div className="relative h-1.5 w-24 overflow-hidden rounded-full bg-[#ECEBE6]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${pctWidth}%`,
                                backgroundColor: getProgressBarColor(metrics.status),
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText status={metrics.status} label={metrics.statusLabel} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#475569]">
                        {metrics.shortAction}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickMark(subject.id, subject.code, 'attended')}
                            title={`Mark attended for ${subject.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F766E] hover:border-[#0F766E]/40 hover:bg-[#F0FDFA] whitespace-nowrap"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Present</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickMark(subject.id, subject.code, 'missed')}
                            title={`Mark missed for ${subject.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:border-[#B91C1C]/40 hover:bg-[#FEF2F2] whitespace-nowrap"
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

      {/* Deterministic Recommendations Section */}
      <section className="rounded-lg border border-[#E5E4DF] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E4DF] px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Academic Risk &amp; Recovery Recommendations
            </h2>
            <p className="text-xs text-[#64748B]">
              Prioritized deterministically from live attendance counts and your {threshold}% threshold
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#64748B]">
            {recommendations.length} {recommendations.length === 1 ? 'advisory' : 'advisories'}
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-[#64748B]">
            Add subjects to receive personalized recovery plans and absence margin advisories.
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E4DF]">
            {recommendations.map((rec) => (
              <li
                key={rec.id}
                className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <StatusText status={rec.severity} label={rec.category} />
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className="font-mono text-[#64748B]">{rec.subjectCode}</span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#64748B]">
                      {rec.metrics.attended}/{rec.metrics.conducted}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">{rec.title}</h3>
                  <p className="text-sm text-[#475569] leading-relaxed max-w-3xl">
                    {rec.detail}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(rec.subjectId)}
                    className="rounded-md border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE] whitespace-nowrap"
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
