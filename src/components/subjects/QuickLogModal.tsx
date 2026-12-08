import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { AttendanceEntryStatus } from '../../types/academic';
import { formatPercentage } from '../../lib/attendance/engine';
import { Modal } from '../ui/Modal';

interface QuickLogModalProps {
  open: boolean;
  onClose: () => void;
  defaultSubjectId?: string;
  onLogged?: (message: string) => void;
}

export function QuickLogModal({
  open,
  onClose,
  defaultSubjectId,
  onLogged,
}: QuickLogModalProps) {
  const { state, subjectMetricsMap, recordAttendance } = useCampusPulse();
  const [subjectId, setSubjectId] = useState<string>('');
  const [status, setStatus] = useState<AttendanceEntryStatus>('attended');
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const initialId =
        defaultSubjectId && state.subjects.some((s) => s.id === defaultSubjectId)
          ? defaultSubjectId
          : state.subjects[0]?.id ?? '';
      setSubjectId(initialId);
      setStatus('attended');
      setDate(new Date().toISOString().slice(0, 10));
      setTopic('');
      setError(null);
    }
  }, [open, defaultSubjectId, state.subjects]);

  const selectedSubject = state.subjects.find((s) => s.id === subjectId);
  const currentMetrics = selectedSubject ? subjectMetricsMap.get(selectedSubject.id) : undefined;

  const previewPct = selectedSubject
    ? ((selectedSubject.attended + (status === 'attended' ? 1 : 0)) /
        (selectedSubject.conducted + 1)) *
      100
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError('Please select a subject first.');
      return;
    }
    const res = recordAttendance(subjectId, status, { date, topic });
    if (!res.ok) {
      setError(res.error ?? 'Could not record attendance.');
      return;
    }
    const subjName = selectedSubject?.name ?? 'Subject';
    onLogged?.(
      `Recorded ${status === 'attended' ? 'attended' : 'missed'} lecture for ${subjName}.`
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Lecture Attendance"
      description="Record a single attended or missed class and update predictions immediately."
    >
      {state.subjects.length === 0 ? (
        <div className="space-y-4 py-2 text-sm text-slate-600">
          <p>You have not added any subjects yet. Add a subject before logging attendance.</p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-medium text-white hover:bg-[#4338CA]"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="quick-log-subject" className="block text-xs font-semibold text-slate-700">
              Subject
            </label>
            <select
              id="quick-log-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            >
              {state.subjects.map((sub) => {
                const m = subjectMetricsMap.get(sub.id);
                return (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name} ({formatPercentage(m?.percentage ?? null)})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">Attendance Status</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStatus('attended')}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                  status === 'attended'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>Attended</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('missed')}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                  status === 'missed'
                    ? 'border-red-600 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <X className="h-4 w-4" />
                <span>Missed</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quick-log-date" className="block text-xs font-semibold text-slate-700">
                Lecture Date
              </label>
              <input
                id="quick-log-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="quick-log-topic" className="block text-xs font-semibold text-slate-700">
                Topic / Note (optional)
              </label>
              <input
                id="quick-log-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Z-Transform ROC"
                maxLength={140}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>
          </div>

          {selectedSubject && previewPct !== null ? (
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span>Projected attendance for {selectedSubject.code}</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums text-slate-900">
                <span>{formatPercentage(currentMetrics?.percentage ?? null)}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span className={status === 'attended' ? 'text-emerald-700' : 'text-red-600'}>
                  {previewPct.toFixed(1)}%
                </span>
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA]"
            >
              Save Record
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
