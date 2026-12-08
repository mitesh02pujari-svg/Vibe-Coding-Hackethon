import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { WeeklyTrendPoint } from '../../types/academic';
import { formatPercentage } from '../../lib/attendance/engine';
import { getSemanticChartColor, StatusText } from '../ui/StatusText';

interface InsightsViewProps {
  onSelectSubject: (subjectId: string) => void;
}

interface SubjectChartRow {
  id: string;
  code: string;
  name: string;
  percentage: number;
  hasData: boolean;
  attended: number;
  missed: number;
  conducted: number;
  status: 'critical' | 'at_risk' | 'borderline' | 'safe' | 'no_data';
  statusLabel: string;
  requiredConsecutive: number | null;
  maxMissable: number;
  isRecoveryImpossible: boolean;
  weeksToRecover: number | null;
  explanation: string;
}

function SubjectComparisonTooltip({
  active,
  payload,
  threshold,
}: {
  active?: boolean;
  payload?: Array<{ payload: SubjectChartRow }>;
  threshold: number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  const gap = row.percentage - threshold;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <div className="font-semibold text-slate-900">{row.name}</div>
      <div className="font-mono text-[11px] text-slate-500">{row.code}</div>
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Attendance</span>
          <span className="font-mono font-semibold tabular-nums text-slate-900">
            {row.hasData ? `${row.percentage.toFixed(1)}%` : 'No data'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Classes</span>
          <span className="font-mono tabular-nums text-slate-700">
            {row.attended} / {row.conducted}
          </span>
        </div>
        {row.hasData ? (
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1">
            <span className="text-slate-500">vs {threshold}% goal</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                gap < 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {gap >= 0 ? '+' : ''}
              {gap.toFixed(1)}%
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function VolumeTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: SubjectChartRow }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <div className="font-semibold text-slate-900">{row.name}</div>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Attended</span>
          <span className="font-mono font-semibold tabular-nums text-[#4F46E5]">
            {row.attended}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Missed</span>
          <span className="font-mono font-semibold tabular-nums text-red-600">
            {row.missed}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1">
          <span className="text-slate-500">Total conducted</span>
          <span className="font-mono font-semibold tabular-nums text-slate-900">
            {row.conducted}
          </span>
        </div>
      </div>
    </div>
  );
}

function WeeklyTrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: WeeklyTrendPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <div className="font-semibold text-slate-900">{pt.weekLabel}</div>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Cumulative</span>
          <span className="font-mono font-semibold tabular-nums text-[#4F46E5]">
            {pt.cumulativePercentage.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Weekly rate</span>
          <span className="font-mono font-semibold tabular-nums text-blue-600">
            {pt.weeklyPercentage.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1 text-[11px] text-slate-500">
          <span>Session counts</span>
          <span className="font-mono tabular-nums">
            {pt.attended} attended · {pt.missed} missed
          </span>
        </div>
      </div>
    </div>
  );
}

export function InsightsView({ onSelectSubject }: InsightsViewProps) {
  const { state, summary, subjectMetricsMap, recommendations, weeklyTrends } = useCampusPulse();
  const { subjects, settings } = state;
  const threshold = settings.attendanceThreshold;

  const subjectChartData = useMemo<SubjectChartRow[]>(() => {
    return subjects
      .map((sub) => {
        const m = subjectMetricsMap.get(sub.id)!;
        return {
          id: sub.id,
          code: sub.code,
          name: sub.name,
          percentage: m.percentage !== null ? Math.round(m.percentage * 10) / 10 : 0,
          hasData: m.percentage !== null,
          attended: m.attended,
          missed: m.missed,
          conducted: m.conducted,
          status: m.status,
          statusLabel: m.statusLabel,
          requiredConsecutive: m.requiredConsecutive,
          maxMissable: m.maxMissable,
          isRecoveryImpossible: m.isRecoveryImpossible,
          weeksToRecover: m.weeksToRecover,
          explanation: m.explanation,
        };
      })
      .sort((a, b) => a.percentage - b.percentage);
  }, [subjects, subjectMetricsMap]);

  const highestSubject = useMemo(() => {
    const withData = subjectChartData.filter((s) => s.hasData);
    if (withData.length === 0) return null;
    return withData[withData.length - 1];
  }, [subjectChartData]);

  const lowestSubject = useMemo(() => {
    const withData = subjectChartData.filter((s) => s.hasData);
    if (withData.length === 0) return null;
    return withData[0];
  }, [subjectChartData]);

  const recentMomentum = useMemo(() => {
    if (weeklyTrends.length < 2) return null;
    const latest = weeklyTrends[weeklyTrends.length - 1];
    const previous = weeklyTrends[weeklyTrends.length - 2];
    return {
      latestWeek: latest.weekLabel,
      latestPct: latest.weeklyPercentage,
      delta: Math.round((latest.weeklyPercentage - previous.weeklyPercentage) * 10) / 10,
    };
  }, [weeklyTrends]);

  const topRecommendations = useMemo(() => recommendations.slice(0, 4), [recommendations]);

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Insights</h1>
        <p className="mt-1 text-sm text-slate-600">
          Subject comparisons, lecture distributions, weekly attendance trends, and recovery math against your {threshold}% target.
        </p>
      </div>

      {/* Insight Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Strongest Subject</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums text-emerald-600">
            {highestSubject ? `${highestSubject.percentage.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 truncate text-xs text-slate-600">
            {highestSubject ? `${highestSubject.code} · ${highestSubject.name}` : 'No data yet'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Highest Risk Subject</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div
            className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${
              lowestSubject && lowestSubject.percentage < threshold
                ? 'text-red-600'
                : 'text-slate-900'
            }`}
          >
            {lowestSubject ? `${lowestSubject.percentage.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 truncate text-xs text-slate-600">
            {lowestSubject ? `${lowestSubject.code} · ${lowestSubject.name}` : 'No data yet'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Attended vs. Missed</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
              <BarChart2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {summary.totalAttended}{' '}
            <span className="text-base font-normal text-slate-400">/ {summary.totalMissed}</span>
          </div>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.totalConducted > 0
              ? `${((summary.totalMissed / summary.totalConducted) * 100).toFixed(1)}% overall absence rate`
              : 'No classes recorded'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Latest Week Velocity</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              {recentMomentum && recentMomentum.delta < 0 ? (
                <TrendingDown className="h-4 w-4 text-amber-600" aria-hidden="true" />
              ) : recentMomentum && recentMomentum.delta > 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Activity className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {recentMomentum ? `${recentMomentum.latestPct.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {recentMomentum
              ? `${recentMomentum.delta >= 0 ? '+' : ''}${recentMomentum.delta.toFixed(1)}% vs prior week (${recentMomentum.latestWeek})`
              : 'Requires at least 2 weeks of logs'}
          </p>
        </div>
      </section>

      {/* Two-Column Chart Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Subject Attendance Comparison */}
        <div className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Subject Attendance Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Sorted lowest to highest against the {threshold}% threshold
              </p>
            </div>
            <span className="font-mono text-xs text-amber-700 tabular-nums">
              Goal {threshold}%
            </span>
          </div>
          <div className="p-5 sm:p-6">
            {subjectChartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-500">
                Add subjects to compare attendance percentages.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectChartData}
                    layout="vertical"
                    margin={{ top: 6, right: 20, left: 4, bottom: 6 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="code"
                      width={62}
                      tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      content={<SubjectComparisonTooltip threshold={threshold} />}
                    />
                    <ReferenceLine
                      x={threshold}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Bar dataKey="percentage" radius={[0, 6, 6, 0]} barSize={20}>
                      {subjectChartData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={getSemanticChartColor(entry.status)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Attended vs Missed Classes */}
        <div className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Classes Attended vs. Missed
              </h2>
              <p className="text-xs text-slate-500">
                Lecture volume breakdown across enrolled courses
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#4F46E5]" aria-hidden="true" />
                <span>Attended</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#F87171]" aria-hidden="true" />
                <span>Missed</span>
              </span>
            </div>
          </div>
          <div className="p-5 sm:p-6">
            {subjectChartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-500">
                Add subjects to inspect attended vs. missed counts.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="code"
                      tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 500 }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip cursor={{ fill: '#F8FAFC' }} content={<VolumeTooltip />} />
                    <Bar
                      dataKey="attended"
                      name="Attended"
                      stackId="lectures"
                      fill="#4F46E5"
                      barSize={26}
                    />
                    <Bar
                      dataKey="missed"
                      name="Missed"
                      stackId="lectures"
                      fill="#F87171"
                      radius={[5, 5, 0, 0]}
                      barSize={26}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Weekly Performance Trend */}
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Weekly Attendance Consistency
            </h2>
            <p className="text-xs text-slate-500">
              Individual week performance compared against cumulative semester trajectory
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4F46E5]" aria-hidden="true" />
              <span>Cumulative</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t-2 border-dashed border-[#2563EB]" aria-hidden="true" />
              <span>Weekly Rate</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="h-0.5 w-3 border-t-2 border-dashed border-amber-500" aria-hidden="true" />
              <span>{threshold}% Goal</span>
            </span>
          </div>
        </div>
        <div className="p-5 sm:p-6">
          {weeklyTrends.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-500">
              Log dated classes to view weekly performance consistency.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={weeklyTrends}
                  margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="insightsCumulativeFill" x1="0" y1="0" x2="0" y2="1">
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
                  <Tooltip content={<WeeklyTrendTooltip />} />
                  <ReferenceLine
                    y={threshold}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulativePercentage"
                    name="Cumulative"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    fill="url(#insightsCumulativeFill)"
                    dot={{ r: 3.5, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 5, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weeklyPercentage"
                    name="Weekly Rate"
                    stroke="#2563EB"
                    strokeWidth={1.75}
                    strokeDasharray="4 3"
                    dot={{ r: 3, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    activeDot={{ r: 4.5, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Strategic Recommendations Grid */}
      {topRecommendations.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Actionable Attendance Priorities
              </h2>
              <p className="text-xs text-slate-500">
                Highest-leverage actions ranked by urgency
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              Top {topRecommendations.length} of {recommendations.length}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {topRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <StatusText status={rec.severity} label={rec.category} />
                    <span className="font-mono tabular-nums text-slate-500">
                      {rec.subjectCode} · {formatPercentage(rec.metrics.percentage)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">{rec.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{rec.detail}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-medium text-slate-500">
                    {rec.metrics.shortAction}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectSubject(rec.subjectId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] whitespace-nowrap"
                  >
                    <span>Simulate</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Risk & Recovery Matrix */}
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-slate-200/80 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Risk &amp; Recovery Matrix
          </h2>
          <p className="text-xs text-slate-500">
            Exact recovery counts and safe absence allowances across all courses
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <th className="px-6 py-3">Subject</th>
                <th className="px-4 py-3 text-right">Current</th>
                <th className="px-4 py-3 text-right">Gap vs. {threshold}%</th>
                <th className="px-4 py-3">Risk Level</th>
                <th className="px-4 py-3 text-right">Consecutive Needed</th>
                <th className="px-4 py-3 text-right">Safe Misses</th>
                <th className="px-6 py-3">Summary Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subjectChartData.map((row) => {
                const metrics = subjectMetricsMap.get(row.id)!;
                const gapText =
                  metrics.percentage === null
                    ? '—'
                    : `${metrics.deficitFromThreshold >= 0 ? '+' : ''}${metrics.deficitFromThreshold.toFixed(1)}%`;

                return (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50/90">
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(row.id)}
                        className="text-left font-semibold text-slate-900 hover:text-[#4F46E5]"
                      >
                        {row.name}
                      </button>
                      <div className="font-mono text-xs text-slate-500">{row.code}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {formatPercentage(metrics.percentage)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums ${
                        metrics.deficitFromThreshold < 0 ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {gapText}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={metrics.status} label={metrics.statusLabel} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                      {metrics.isRecoveryImpossible
                        ? 'Impossible'
                        : metrics.requiredConsecutive ?? 0}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                      {metrics.maxMissable}
                    </td>
                    <td className="max-w-md px-6 py-3.5 text-xs leading-relaxed text-slate-600">
                      {metrics.explanation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
