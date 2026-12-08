import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import { formatPercentage } from '../../lib/attendance/engine';
import { getProgressBarColor, StatusText } from '../ui/StatusText';

interface InsightsViewProps {
  onSelectSubject: (subjectId: string) => void;
}

export function InsightsView({ onSelectSubject }: InsightsViewProps) {
  const { state, summary, subjectMetricsMap, weeklyTrends } = useCampusPulse();
  const { subjects, settings } = state;
  const threshold = settings.attendanceThreshold;

  const subjectChartData = useMemo(() => {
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Academic Insights</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Subject comparisons, attended versus missed distributions, weekly trends, and risk breakdown against your {threshold}% threshold.
        </p>
      </div>

      {/* Insight Summary Strip */}
      <section className="grid grid-cols-1 divide-y divide-[#E5E4DF] rounded-lg border border-[#E5E4DF] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5 sm:border-b sm:border-[#E5E4DF] lg:border-b-0">
          <div className="text-xs font-medium text-[#64748B]">Strongest Subject</div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#0F766E]">
            {highestSubject ? `${highestSubject.percentage.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-[#475569] truncate">
            {highestSubject ? `${highestSubject.code} · ${highestSubject.name}` : 'No data yet'}
          </p>
        </div>

        <div className="p-5 sm:border-b sm:border-l sm:border-[#E5E4DF] lg:border-b-0 lg:border-l-0">
          <div className="text-xs font-medium text-[#64748B]">Highest Risk Subject</div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#B91C1C]">
            {lowestSubject ? `${lowestSubject.percentage.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-[#475569] truncate">
            {lowestSubject ? `${lowestSubject.code} · ${lowestSubject.name}` : 'No data yet'}
          </p>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#64748B]">Attended vs. Missed</div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {summary.totalAttended}{' '}
            <span className="text-sm font-normal text-[#64748B]">/ {summary.totalMissed}</span>
          </div>
          <p className="mt-1 text-xs text-[#475569] tabular-nums">
            {summary.totalConducted > 0
              ? `${((summary.totalMissed / summary.totalConducted) * 100).toFixed(1)}% absence rate overall`
              : 'No classes recorded'}
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-[#E5E4DF] lg:border-l-0">
          <div className="text-xs font-medium text-[#64748B]">Latest Week Velocity</div>
          <div className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {recentMomentum ? `${recentMomentum.latestPct.toFixed(1)}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-[#475569] tabular-nums">
            {recentMomentum
              ? `${recentMomentum.delta >= 0 ? '+' : ''}${recentMomentum.delta.toFixed(1)}% vs prior week (${recentMomentum.latestWeek})`
              : 'Requires at least 2 weeks of logs'}
          </p>
        </div>
      </section>

      {/* Two-Column Chart Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Subject Attendance Comparison */}
        <div className="rounded-lg border border-[#E5E4DF] bg-white">
          <div className="border-b border-[#E5E4DF] px-6 py-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Subject Attendance Comparison
            </h2>
            <p className="text-xs text-[#64748B]">
              Sorted from lowest to highest relative to the {threshold}% threshold line
            </p>
          </div>
          <div className="p-6">
            {subjectChartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#64748B]">
                Add subjects to compare attendance percentages.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectChartData}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 6, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E4DF" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={{ stroke: '#E5E4DF' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="code"
                      width={60}
                      tick={{ fontSize: 12, fill: '#0F172A' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E4DF',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                      formatter={(value, _name, item) => {
                        const row = item?.payload as
                          | { attended: number; conducted: number; name: string }
                          | undefined;
                        return [
                          `${Number(value ?? 0).toFixed(1)}% (${row?.attended ?? 0}/${row?.conducted ?? 0})`,
                          row?.name ?? 'Attendance',
                        ];
                      }}
                    />
                    <ReferenceLine
                      x={threshold}
                      stroke="#B45309"
                      strokeDasharray="4 4"
                    />
                    <Bar dataKey="percentage" radius={[0, 4, 4, 0]} barSize={22}>
                      {subjectChartData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={getProgressBarColor(entry.status)}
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
        <div className="rounded-lg border border-[#E5E4DF] bg-white">
          <div className="border-b border-[#E5E4DF] px-6 py-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Classes Attended vs. Missed
            </h2>
            <p className="text-xs text-[#64748B]">
              Total lecture volume breakdown across enrolled subjects
            </p>
          </div>
          <div className="p-6">
            {subjectChartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-xs text-[#64748B]">
                Add subjects to inspect attended vs. missed counts.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E4DF" vertical={false} />
                    <XAxis
                      dataKey="code"
                      tick={{ fontSize: 12, fill: '#0F172A' }}
                      axisLine={{ stroke: '#E5E4DF' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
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
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="attended"
                      name="Attended"
                      stackId="lectures"
                      fill="#0F766E"
                      barSize={28}
                    />
                    <Bar
                      dataKey="missed"
                      name="Missed"
                      stackId="lectures"
                      fill="#DC2626"
                      radius={[4, 4, 0, 0]}
                      barSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Weekly Performance Trend */}
      <section className="rounded-lg border border-[#E5E4DF] bg-white">
        <div className="border-b border-[#E5E4DF] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Weekly Attendance Consistency
          </h2>
          <p className="text-xs text-[#64748B]">
            Comparing individual week attendance rates against cumulative semester trajectory
          </p>
        </div>
        <div className="p-6">
          {weeklyTrends.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-[#64748B]">
              Log dated classes to view weekly performance consistency.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={weeklyTrends}
                  margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                >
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
                    }}
                    formatter={(value, name) => [
                      `${Number(value ?? 0).toFixed(1)}%`,
                      name === 'cumulativePercentage' ? 'Cumulative' : 'Weekly Rate',
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <ReferenceLine
                    y={threshold}
                    stroke="#B45309"
                    strokeDasharray="4 4"
                  />
                  <Line
                    type="monotone"
                    dataKey="cumulativePercentage"
                    name="Cumulative"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#0F766E' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weeklyPercentage"
                    name="Weekly Rate"
                    stroke="#475569"
                    strokeWidth={1.75}
                    strokeDasharray="4 3"
                    dot={{ r: 3, fill: '#475569' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Risk & Recovery Matrix */}
      <section className="rounded-lg border border-[#E5E4DF] bg-white">
        <div className="border-b border-[#E5E4DF] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Risk &amp; Recovery Matrix
          </h2>
          <p className="text-xs text-[#64748B]">
            Detailed mathematical breakdown of recovery requirements and safe absence allowances
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E4DF] bg-[#F8F7F4]/60 text-xs font-medium text-[#64748B]">
                <th className="px-6 py-3">Subject</th>
                <th className="px-4 py-3 text-right">Current</th>
                <th className="px-4 py-3 text-right">Gap vs. {threshold}%</th>
                <th className="px-4 py-3">Risk Level</th>
                <th className="px-4 py-3 text-right">Consecutive Needed</th>
                <th className="px-4 py-3 text-right">Safe Misses</th>
                <th className="px-6 py-3">Summary Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E4DF]">
              {subjectChartData.map((row) => {
                const metrics = subjectMetricsMap.get(row.id)!;
                const gapText =
                  metrics.percentage === null
                    ? '—'
                    : `${metrics.deficitFromThreshold >= 0 ? '+' : ''}${metrics.deficitFromThreshold.toFixed(1)}%`;

                return (
                  <tr key={row.id} className="hover:bg-[#F8F7F4]/60">
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(row.id)}
                        className="text-left font-medium text-[#0F172A] hover:text-[#0F766E]"
                      >
                        {row.name}
                      </button>
                      <div className="font-mono text-xs text-[#64748B]">{row.code}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                      {formatPercentage(metrics.percentage)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono text-xs tabular-nums ${
                        metrics.deficitFromThreshold < 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                      }`}
                    >
                      {gapText}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={metrics.status} label={metrics.statusLabel} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0F172A]">
                      {metrics.isRecoveryImpossible
                        ? 'Impossible'
                        : metrics.requiredConsecutive ?? 0}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0F172A]">
                      {metrics.maxMissable}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#475569] max-w-md leading-relaxed">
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
