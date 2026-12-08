import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Trash2, X } from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import {
  formatPercentage,
  simulateFutureAttendance,
} from '../../lib/attendance/engine';
import { Modal } from '../ui/Modal';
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
        <div className="grid grid-cols-2 gap-4 rounded-md bg-[#F8F7F4] p-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[#64748B]">Attendance</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
              {formatPercentage(metrics.percentage)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Record</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
              {metrics.attended}/{metrics.conducted}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Status</div>
            <div className="mt-1.5">
              <StatusText status={metrics.status} label={metrics.statusLabel} />
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">
              {metrics.requiredConsecutive && metrics.requiredConsecutive > 0
                ? 'Recovery Needed'
                : 'Absence Allowance'}
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
              {metrics.isRecoveryImpossible
                ? 'N/A'
                : metrics.requiredConsecutive && metrics.requiredConsecutive > 0
                  ? `+${metrics.requiredConsecutive}`
                  : metrics.maxMissable}
            </div>
          </div>
        </div>

        {/* Mathematical Explanation */}
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-[#0F172A]">Attendance Analysis</h3>
          <p className="text-sm leading-relaxed text-[#475569]">{metrics.explanation}</p>
        </div>

        {/* Interactive What-If Predictor */}
        <div className="border-t border-[#E5E4DF] pt-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                What-If Scenario Simulator
              </h3>
              <p className="text-xs text-[#64748B]">
                Test how upcoming attended or missed lectures change your percentage
              </p>
            </div>
            {simAttend > 0 || simMiss > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSimAttend(0);
                  setSimMiss(0);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-attend" className="font-medium text-[#0F172A]">
                  Attend next classes
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#0F766E]">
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
                className="mt-2 w-full accent-[#0F766E]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-miss" className="font-medium text-[#0F172A]">
                  Miss next classes
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#B91C1C]">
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
                className="mt-2 w-full accent-[#B91C1C]"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#F8F7F4] px-4 py-3 text-xs">
            <div className="text-[#475569]">
              Projected:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                {simulated.attended}/{simulated.conducted} ({formatPercentage(simulated.percentage)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <StatusText status={simulated.status} label={simulated.statusLabel} />
              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
              <span className="text-[#475569]">{simulated.shortAction}</span>
            </div>
          </div>
        </div>

        {/* Log New Entry Inline */}
        <div className="border-t border-[#E5E4DF] pt-5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Record Lecture</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="date"
              aria-label="Lecture date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none sm:col-span-4"
            />
            <input
              type="text"
              aria-label="Lecture topic"
              value={logTopic}
              onChange={(e) => setLogTopic(e.target.value)}
              placeholder="Optional topic or lab note"
              maxLength={140}
              className="rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none sm:col-span-4"
            />
            <div className="grid grid-cols-2 gap-2 sm:col-span-4">
              <button
                type="button"
                onClick={() => handleRecord('attended')}
                className="inline-flex items-center justify-center gap-1 rounded-md bg-[#0F766E] px-3 py-2 text-xs font-medium text-white hover:bg-[#115E59]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Attended</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecord('missed')}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Missed</span>
              </button>
            </div>
          </div>
        </div>

        {/* Attendance History Table */}
        <div className="border-t border-[#E5E4DF] pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">Attendance History</h3>
            <span className="font-mono text-xs tabular-nums text-[#64748B]">
              {subject.history.length} {subject.history.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          {subject.history.length === 0 ? (
            <p className="mt-3 text-xs text-[#64748B]">
              No dated attendance records logged for this subject yet.
            </p>
          ) : (
            <div className="mt-3 max-h-60 overflow-y-auto rounded-md border border-[#E5E4DF]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[#F8F7F4] text-[#64748B]">
                  <tr className="border-b border-[#E5E4DF]">
                    <th className="px-3.5 py-2.5 font-medium">Date</th>
                    <th className="px-3.5 py-2.5 font-medium">Status</th>
                    <th className="px-3.5 py-2.5 font-medium">Topic / Note</th>
                    <th className="px-3.5 py-2.5 text-right font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E4DF] bg-white">
                  {subject.history.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F8F7F4]/60">
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-[#475569] whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            entry.status === 'attended'
                              ? 'text-[#0F766E]'
                              : 'text-[#B91C1C]'
                          }`}
                        >
                          {entry.status === 'attended' ? 'Attended' : 'Missed'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#475569]">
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
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
