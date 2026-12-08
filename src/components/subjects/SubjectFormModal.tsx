import React, { useEffect, useState } from 'react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { Subject } from '../../types/academic';
import { evaluateSubjectAttendance, formatPercentage } from '../../lib/attendance/engine';
import { Modal } from '../ui/Modal';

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
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="sub-name" className="block text-sm font-medium text-[#0F172A]">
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
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sub-code" className="block text-sm font-medium text-[#0F172A]">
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
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm uppercase text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="sub-faculty" className="block text-sm font-medium text-[#0F172A]">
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
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sub-weekly" className="block text-sm font-medium text-[#0F172A]">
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
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sub-conducted" className="block text-sm font-medium text-[#0F172A]">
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
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sub-attended" className="block text-sm font-medium text-[#0F172A]">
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
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
        </div>

        {parsedAttended > parsedConducted ? (
          <p className="text-xs font-medium text-[#B91C1C]">
            Attended lectures cannot exceed total conducted lectures.
          </p>
        ) : liveMetrics ? (
          <div className="rounded-md bg-[#F8F7F4] px-4 py-3 text-xs text-[#475569]">
            <div className="flex items-center justify-between font-medium text-[#0F172A]">
              <span>Calculated Standing</span>
              <span className="font-mono tabular-nums">
                {formatPercentage(liveMetrics.percentage)} · {liveMetrics.statusLabel}
              </span>
            </div>
            <p className="mt-1 leading-relaxed">{liveMetrics.explanation}</p>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-[#E5E4DF] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E5E4DF] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8F7F4] hover:text-[#0F172A]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={invalidNumbers}
            className="rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-50"
          >
            {editingSubject ? 'Save Changes' : 'Add Subject'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
