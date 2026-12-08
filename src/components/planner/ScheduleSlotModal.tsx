import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, FlaskConical, MapPin, Trash2, Users } from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { DayOfWeek, ScheduleSlot, SessionType } from '../../types/academic';
import { DAYS_OF_WEEK, timeToMinutes } from '../../lib/attendance/planner';
import { Modal } from '../ui/Modal';

interface ScheduleSlotModalProps {
  open: boolean;
  onClose: () => void;
  editingSlot?: ScheduleSlot | null;
  defaultDay?: DayOfWeek;
  onSaved?: (message: string) => void;
}

const SESSION_TYPES: Array<{
  value: SessionType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'Lecture', label: 'Lecture', icon: BookOpen },
  { value: 'Lab', label: 'Lab', icon: FlaskConical },
  { value: 'Tutorial', label: 'Tutorial', icon: Users },
];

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

  const durationMinutes = timeToMinutes(endTime) - timeToMinutes(startTime);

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
        <div className="space-y-4 text-sm text-slate-600">
          <p>Add at least one subject before creating weekly timetable slots.</p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="slot-subject" className="block text-xs font-semibold text-slate-700">
              Subject
            </label>
            <select
              id="slot-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
            >
              {state.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">Day of Week</span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {DAYS_OF_WEEK.map((d) => {
                const selected = day === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDay(d)}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4338CA]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {d.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">Session Type</span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {SESSION_TYPES.map((item) => {
                const Icon = item.icon;
                const selected = type === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setType(item.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4338CA]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Time Range</span>
              {durationMinutes > 0 ? (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-slate-500">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {durationMinutes >= 60
                    ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60 > 0 ? `${durationMinutes % 60}m` : ''}`.trim()
                    : `${durationMinutes}m`}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-red-600">
                  End time must be after start
                </span>
              )}
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="slot-start" className="sr-only">
                  Start Time
                </label>
                <input
                  id="slot-start"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="slot-end" className="sr-only">
                  End Time
                </label>
                <input
                  id="slot-end"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="slot-room" className="block text-xs font-semibold text-slate-700">
              Room / Lab Location
            </label>
            <div className="relative mt-1.5">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="slot-room"
                type="text"
                maxLength={40}
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g., LH-204 or ECE Lab 2"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200/80 pt-4">
            {editingSlot ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100/80 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] whitespace-nowrap"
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
