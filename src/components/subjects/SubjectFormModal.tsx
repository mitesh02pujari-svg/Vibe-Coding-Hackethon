import React, { useEffect, useState } from 'react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { Subject } from '../../types/academic';
import { evaluateSubjectAttendance, formatPercentage } from '../../lib/attendance/engine';
import { Modal } from '../ui/Modal';
import { AttendanceProgressBar } from '../ui/AttendanceProgressBar';
import { StatusText } from '../ui/StatusText';

interface SubjectFormModalProps {
  open: boolean;
  onClose: () => void;
  editingSubject?: Subject | null;
  onSaved?: (message: string) => void;
}

export function SubjectFormModal({
  open,
  onClose,
  editingSubject,
  onSaved,
}: SubjectFormModalProps) {
  const { state, addSubject, updateSubject } = useCampusPulse();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [faculty, setFaculty] = useState('');
  const [weeklyLectures, setWeeklyLectures] = useState('3');
  const [conducted, setConducted] = useState('0');
  const [attended, setAttended] = useState('0');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingSubject) {
        setName(editingSubject.name);
        setCode(editingSubject.code);
        setFaculty(editingSubject.faculty);
        setWeeklyLectures(String(editingSubject.weeklyLectures));
        setConducted(String(editingSubject.conducted));
        setAttended(String(editingSubject.attended));
      } else {
        setName('');
        setCode('');
        setFaculty('');
        setWeeklyLectures('3');
        setConducted('0');
        setAttended('0');
      }
      setError(null);
    }
  }, [open, editingSubject]);

  const parsedConducted = Number(conducted);
  const parsedAttended = Number(attended);
  const parsedWeekly = Number(weeklyLectures);
  const invalidNumbers =
    !Number.isInteger(parsedConducted) ||
    !Number.isInteger(parsedAttended) ||
    parsedConducted < 0 ||
    parsedAttended < 0 ||
    parsedAttended > parsedConducted;

  const liveMetrics = !invalidNumbers
    ? evaluateSubjectAttendance(
        {
          name: name.trim() || 'This subject',
          attended: parsedAttended,
          conducted: parsedConducted,
          weeklyLectures: Number.isInteger(parsedWeekly) && parsedWeekly > 0 ? parsedWeekly : 3,
        },
        state.settings.attendanceThreshold
      )
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      name,
      code,
      faculty,
      weeklyLectures: Number(weeklyLectures),
      conducted: Number(conducted),
      attended: Number(attended),
    };

    const res = editingSubject
      ? updateSubject(editingSubject.id, payload)
      : addSubject(payload);

    if (!res.ok) {
      setError(res.error ?? 'Please verify all subject fields.');
      return;
    }

    onSaved?.(
      editingSubject
        ? `Updated ${payload.name.trim()}.`
        : `Added ${payload.name.trim()} to your subjects.`
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSubject ? 'Edit Subject' : 'Add Subject'}
      description={
        editingSubject
          ? 'Update course details, weekly frequency, or cumulative lecture totals.'
          : 'Configure a new course to track attendance, risks, and recovery targets.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="sub-name" className="block text-xs font-semibold text-slate-700">
              Subject Name
            </label>
            <input
              id="sub-name"
              type="text"
              required
              maxLength={90}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Operating Systems"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sub-code" className="block text-xs font-semibold text-slate-700">
              Course Code
            </label>
            <input
              id="sub-code"
              type="text"
              required
              maxLength={16}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g., CS301"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm uppercase text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="sub-faculty" className="block text-xs font-semibold text-slate-700">
              Faculty Instructor
            </label>
            <input
              id="sub-faculty"
              type="text"
              required
              maxLength={80}
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              placeholder="e.g., Dr. Kavita Deshpande"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sub-weekly" className="block text-xs font-semibold text-slate-700">
              Lectures / Week
            </label>
            <input
              id="sub-weekly"
              type="number"
              min={1}
              max={20}
              step={1}
              required
              value={weeklyLectures}
              onChange={(e) => setWeeklyLectures(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sub-conducted" className="block text-xs font-semibold text-slate-700">
              Total Conducted Lectures
            </label>
            <input
              id="sub-conducted"
              type="number"
              min={0}
              step={1}
              required
              value={conducted}
              onChange={(e) => setConducted(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sub-attended" className="block text-xs font-semibold text-slate-700">
              Attended Lectures
            </label>
            <input
              id="sub-attended"
              type="number"
              min={0}
              step={1}
              required
              value={attended}
              onChange={(e) => setAttended(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            />
          </div>
        </div>

        {parsedAttended > parsedConducted ? (
          <p className="text-xs font-medium text-red-600">
            Attended lectures cannot exceed total conducted lectures.
          </p>
        ) : liveMetrics ? (
          <div className="space-y-2.5 rounded-lg bg-slate-50 px-4 py-3.5 text-xs text-slate-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">Calculated Standing</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatPercentage(liveMetrics.percentage)}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <StatusText status={liveMetrics.status} label={liveMetrics.statusLabel} />
              </div>
            </div>
            <AttendanceProgressBar
              percentage={liveMetrics.percentage}
              threshold={state.settings.attendanceThreshold}
              status={liveMetrics.status}
              heightClass="h-1.5"
            />
            <p className="leading-relaxed">{liveMetrics.explanation}</p>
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
            disabled={invalidNumbers}
            className="rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:opacity-50"
          >
            {editingSubject ? 'Save Changes' : 'Add Subject'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
