import { useEffect, useState } from 'react';
import { ArrowRight, Check, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import {
  formatPercentage,
  simulateFutureAttendance,
} from '../../lib/attendance/engine';
import { Modal } from '../ui/Modal';
import { AttendanceProgressBar } from '../ui/AttendanceProgressBar';
import { StatusText } from '../ui/StatusText';

interface SubjectDetailModalProps {
  subjectId: string | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function SubjectDetailModal({
  subjectId,
  onClose,
  onNotify,
}: SubjectDetailModalProps) {
  const {
    state,
    subjectMetricsMap,
    recordAttendance,
    deleteAttendanceRecord,
  } = useCampusPulse();

  const subject = subjectId ? state.subjects.find((s) => s.id === subjectId) ?? null : null;
  const metrics = subject ? subjectMetricsMap.get(subject.id) ?? null : null;
  const threshold = state.settings.attendanceThreshold;

  const [simAttend, setSimAttend] = useState(0);
  const [simMiss, setSimMiss] = useState(0);
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logTopic, setLogTopic] = useState('');

  useEffect(() => {
    setSimAttend(0);
    setSimMiss(0);
    setLogDate(new Date().toISOString().slice(0, 10));
    setLogTopic('');
  }, [subjectId]);

  if (!subject || !metrics) return null;

  const simulated = simulateFutureAttendance(
    subject.attended,
    subject.conducted,
    simAttend,
    simMiss,
    threshold
  );

  const handleRecord = (status: 'attended' | 'missed') => {
    const res = recordAttendance(subject.id, status, { date: logDate, topic: logTopic });
    if (res.ok) {
      setLogTopic('');
      onNotify(
        `Logged ${status === 'attended' ? 'attended' : 'missed'} lecture for ${subject.code}.`
      );
    }
  };

  return (
    <Modal
      open={Boolean(subject)}
      onClose={onClose}
      title={subject.name}
      description={`${subject.code} · ${subject.faculty} · ${subject.weeklyLectures} lectures/week`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Current Standing Summary */}
        <div className="space-y-4 rounded-xl bg-slate-50 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <div className="text-xs font-medium text-slate-500">Attendance</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {formatPercentage(metrics.percentage)}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Record</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {metrics.attended}
                <span className="text-base font-normal text-slate-400">/{metrics.conducted}</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Standing</div>
              <div className="mt-2">
                <StatusText status={metrics.status} label={metrics.statusLabel} />
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">
                {metrics.requiredConsecutive && metrics.requiredConsecutive > 0
                  ? 'Recovery Needed'
                  : 'Safe Allowance'}
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {metrics.isRecoveryImpossible
                  ? 'N/A'
                  : metrics.requiredConsecutive && metrics.requiredConsecutive > 0
                    ? `+${metrics.requiredConsecutive}`
                    : metrics.maxMissable}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <AttendanceProgressBar
              percentage={metrics.percentage}
              threshold={threshold}
              status={metrics.status}
              heightClass="h-2"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
              <span>{metrics.missed} missed total</span>
              <span>Target requirement: {threshold}%</span>
            </div>
          </div>

          <p className="border-t border-slate-200/80 pt-3 text-xs leading-relaxed text-slate-600">
            {metrics.explanation}
          </p>
        </div>

        {/* Interactive What-If Predictor */}
        <div className="border-t border-slate-200/80 pt-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  What-If Scenario Simulator
                </h3>
                <p className="text-xs text-slate-500">
                  Preview how upcoming attended or missed classes shift your percentage
                </p>
              </div>
            </div>
            {simAttend > 0 || simMiss > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSimAttend(0);
                  setSimMiss(0);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200/80 bg-white p-3.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-attend" className="font-medium text-slate-700">
                  Attend next classes
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#4F46E5]">
                  +{simAttend}
                </span>
              </div>
              <input
                id="sim-attend"
                type="range"
                min={0}
                max={20}
                value={simAttend}
                onChange={(e) => setSimAttend(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#4F46E5]"
              />
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-white p-3.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-miss" className="font-medium text-slate-700">
                  Miss next classes
                </label>
                <span className="font-mono font-semibold tabular-nums text-red-600">
                  +{simMiss}
                </span>
              </div>
              <input
                id="sim-miss"
                type="range"
                min={0}
                max={15}
                value={simMiss}
                onChange={(e) => setSimMiss(Number(e.target.value))}
                className="mt-2.5 w-full accent-red-600"
              />
            </div>
          </div>

          <div className="mt-3 space-y-2.5 rounded-lg bg-[#EEF2FF]/60 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-slate-600">
                <span>Projected:</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {formatPercentage(metrics.percentage)}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatPercentage(simulated.percentage)} ({simulated.attended}/{simulated.conducted})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <StatusText status={simulated.status} label={simulated.statusLabel} />
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-600">{simulated.shortAction}</span>
              </div>
            </div>
            <AttendanceProgressBar
              percentage={simulated.percentage}
              threshold={threshold}
              status={simulated.status}
              heightClass="h-1.5"
            />
          </div>
        </div>

        {/* Log New Entry Inline */}
        <div className="border-t border-slate-200/80 pt-5">
          <h3 className="text-sm font-semibold text-slate-900">Record Lecture</h3>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <input
              type="date"
              aria-label="Lecture date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none sm:col-span-4"
            />
            <input
              type="text"
              aria-label="Lecture topic"
              value={logTopic}
              onChange={(e) => setLogTopic(e.target.value)}
              placeholder="Optional topic or lab note"
              maxLength={140}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none sm:col-span-4"
            />
            <div className="grid grid-cols-2 gap-2 sm:col-span-4">
              <button
                type="button"
                onClick={() => handleRecord('attended')}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Attended</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecord('missed')}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100/80 whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Missed</span>
              </button>
            </div>
          </div>
        </div>

        {/* Attendance History Table */}
        <div className="border-t border-slate-200/80 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Attendance History</h3>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {subject.history.length} {subject.history.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {subject.history.length === 0 ? (
            <div className="mt-3 rounded-lg bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
              No dated attendance records logged for this subject yet.
            </div>
          ) : (
            <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-slate-200/80">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500">
                  <tr className="border-b border-slate-200/80">
                    <th className="px-3.5 py-2.5 font-medium">Date</th>
                    <th className="px-3.5 py-2.5 font-medium">Status</th>
                    <th className="px-3.5 py-2.5 font-medium">Topic / Note</th>
                    <th className="px-3.5 py-2.5 text-right font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {subject.history.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/80">
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            entry.status === 'attended'
                              ? 'text-emerald-700'
                              : 'text-red-600'
                          }`}
                        >
                          {entry.status === 'attended' ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <X className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{entry.status === 'attended' ? 'Attended' : 'Missed'}</span>
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        {entry.topic || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            deleteAttendanceRecord(subject.id, entry.id);
                            onNotify(`Removed ${entry.date} record from ${subject.code}.`);
                          }}
                          aria-label={`Remove record from ${entry.date}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
