import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { DayOfWeek, ScheduleSlot, SessionType } from '../../types/academic';
import { DAYS_OF_WEEK } from '../../lib/attendance/planner';
import { Modal } from '../ui/Modal';

interface ScheduleSlotModalProps {
  open: boolean;
  onClose: () => void;
  editingSlot?: ScheduleSlot | null;
  defaultDay?: DayOfWeek;
  onSaved?: (message: string) => void;
}

const SESSION_TYPES: SessionType[] = ['Lecture', 'Lab', 'Tutorial'];

export function ScheduleSlotModal({
  open,
  onClose,
  editingSlot,
  defaultDay = 'Monday',
  onSaved,
}: ScheduleSlotModalProps) {
  const { state, addScheduleSlot, updateScheduleSlot, deleteScheduleSlot } = useCampusPulse();

  const [subjectId, setSubjectId] = useState('');
  const [day, setDay] = useState<DayOfWeek>(defaultDay);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [room, setRoom] = useState('');
  const [type, setType] = useState<SessionType>('Lecture');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingSlot) {
        setSubjectId(editingSlot.subjectId);
        setDay(editingSlot.day);
        setStartTime(editingSlot.startTime);
        setEndTime(editingSlot.endTime);
        setRoom(editingSlot.room);
        setType(editingSlot.type);
      } else {
        setSubjectId(state.subjects[0]?.id ?? '');
        setDay(defaultDay);
        setStartTime('09:00');
        setEndTime('10:00');
        setRoom('');
        setType('Lecture');
      }
      setError(null);
    }
  }, [open, editingSlot, defaultDay, state.subjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      subjectId,
      day,
      startTime,
      endTime,
      room: room.trim() || 'TBA',
      type,
    };

    const res = editingSlot
      ? updateScheduleSlot(editingSlot.id, payload)
      : addScheduleSlot(payload);

    if (!res.ok) {
      setError(res.error ?? 'Could not save timetable session.');
      return;
    }

    onSaved?.(editingSlot ? 'Updated timetable session.' : 'Added session to weekly timetable.');
    onClose();
  };

  const handleDelete = () => {
    if (!editingSlot) return;
    deleteScheduleSlot(editingSlot.id);
    onSaved?.('Removed session from weekly timetable.');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSlot ? 'Edit Scheduled Session' : 'Add Timetable Session'}
      description="Schedule a weekly lecture, lab, or tutorial slot. Overlapping times on the same day are automatically prevented."
    >
      {state.subjects.length === 0 ? (
        <div className="space-y-3 text-sm text-[#475569]">
          <p>Add at least one subject before creating weekly timetable slots.</p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white"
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
            <label htmlFor="slot-subject" className="block text-sm font-medium text-[#0F172A]">
              Subject
            </label>
            <select
              id="slot-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              {state.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="slot-day" className="block text-sm font-medium text-[#0F172A]">
                Day of Week
              </label>
              <select
                id="slot-day"
                value={day}
                onChange={(e) => setDay(e.target.value as DayOfWeek)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="slot-type" className="block text-sm font-medium text-[#0F172A]">
                Session Type
              </label>
              <select
                id="slot-type"
                value={type}
                onChange={(e) => setType(e.target.value as SessionType)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              >
                {SESSION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="slot-start" className="block text-sm font-medium text-[#0F172A]">
                Start Time
              </label>
              <input
                id="slot-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="slot-end" className="block text-sm font-medium text-[#0F172A]">
                End Time
              </label>
              <input
                id="slot-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="slot-room" className="block text-sm font-medium text-[#0F172A]">
              Room / Lab Location
            </label>
            <input
              id="slot-room"
              type="text"
              maxLength={40}
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g., LH-204 or ECE Lab 2"
              className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#E5E4DF] pt-4">
            {editingSlot ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove Slot</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#E5E4DF] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8F7F4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
              >
                {editingSlot ? 'Save Changes' : 'Add Session'}
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
