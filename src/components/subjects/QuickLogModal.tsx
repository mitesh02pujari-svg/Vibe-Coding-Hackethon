import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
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

  const previewPct =
    selectedSubject
      ? (((selectedSubject.attended + (status === 'attended' ? 1 : 0)) /
          (selectedSubject.conducted + 1)) *
          100)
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
        <div className="space-y-3 py-2 text-sm text-[#475569]">
          <p>You have not added any subjects yet. Add a subject before logging attendance.</p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]">
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="quick-log-subject" className="block text-sm font-medium text-[#0F172A]">
              Subject
            </label>
            <select
              id="quick-log-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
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
            <span className="block text-sm font-medium text-[#0F172A]">Outcome</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus('attended')}
                className={`flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors ${
                  status === 'attended'
                    ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                    : 'border-[#E5E4DF] bg-white text-[#475569] hover:bg-[#F8F7F4]'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>Attended</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('missed')}
                className={`flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors ${
                  status === 'missed'
                    ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                    : 'border-[#E5E4DF] bg-white text-[#475569] hover:bg-[#F8F7F4]'
                }`}
              >
                <X className="h-4 w-4" />
                <span>Missed</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quick-log-date" className="block text-sm font-medium text-[#0F172A]">
                Lecture Date
              </label>
              <input
                id="quick-log-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="quick-log-topic" className="block text-sm font-medium text-[#0F172A]">
                Topic / Note (optional)
              </label>
              <input
                id="quick-log-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Z-Transform ROC"
                maxLength={140}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          {selectedSubject && previewPct !== null ? (
            <div className="flex items-center justify-between border-t border-[#E5E4DF] pt-3 text-xs text-[#475569]">
              <span>Projected attendance for {selectedSubject.code}</span>
              <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                {formatPercentage(currentMetrics?.percentage ?? null)} → {previewPct.toFixed(1)}%
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E5E4DF] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8F7F4] hover:text-[#0F172A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
            >
              Save Record
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
