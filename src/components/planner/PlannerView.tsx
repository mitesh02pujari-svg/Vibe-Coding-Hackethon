import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, X } from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { DayOfWeek, ScheduleSlot } from '../../types/academic';
import { formatPercentage } from '../../lib/attendance/engine';
import {
  DAYS_OF_WEEK,
  formatTime12h,
  getTodayDayName,
  getUpcomingLectures,
  sortSlotsByTime,
} from '../../lib/attendance/planner';
import { StatusText } from '../ui/StatusText';
import { ScheduleSlotModal } from './ScheduleSlotModal';

interface PlannerViewProps {
  onSelectSubject: (subjectId: string) => void;
  onNotify: (msg: string) => void;
}

export function PlannerView({ onSelectSubject, onNotify }: PlannerViewProps) {
  const { state, subjectMetricsMap, recordAttendance } = useCampusPulse();
  const { subjects, schedule, settings } = state;

  const visibleDays: DayOfWeek[] = settings.includeSaturdayInTimetable
    ? DAYS_OF_WEEK
    : DAYS_OF_WEEK.slice(0, 5);

  const todayName = getTodayDayName();
  const initialSelectedDay: DayOfWeek =
    todayName !== 'Sunday' && visibleDays.includes(todayName) ? todayName : 'Monday';

  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(initialSelectedDay);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [modalDefaultDay, setModalDefaultDay] = useState<DayOfWeek>(initialSelectedDay);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const upcoming = useMemo(
    () => getUpcomingLectures(schedule, subjects, new Date(), 1),
    [schedule, subjects]
  );
  const nextLecture = upcoming[0] ?? null;

  const slotsByDay = useMemo(() => {
    const map = new Map<DayOfWeek, ScheduleSlot[]>();
    for (const d of DAYS_OF_WEEK) {
      map.set(d, []);
    }
    for (const slot of schedule) {
      const list = map.get(slot.day);
      if (list) list.push(slot);
    }
    for (const d of DAYS_OF_WEEK) {
      map.set(d, sortSlotsByTime(map.get(d) ?? []));
    }
    return map;
  }, [schedule]);

  const attentionSubjects = useMemo(
    () =>
      subjects.filter((s) => {
        const m = subjectMetricsMap.get(s.id);
        return m && (m.status === 'critical' || m.status === 'at_risk' || m.status === 'borderline');
      }),
    [subjects, subjectMetricsMap]
  );

  const openAddForDay = (day: DayOfWeek) => {
    setEditingSlot(null);
    setModalDefaultDay(day);
    setModalOpen(true);
  };

  const openEditSlot = (slot: ScheduleSlot) => {
    setEditingSlot(slot);
    setModalDefaultDay(slot.day);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Weekly Academic Planner</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Structured weekly lecture timetable linked with live attendance risk indicators.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1 rounded-md bg-[#ECEBE6] p-1">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Week Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                viewMode === 'day'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Day Agenda
            </button>
          </div>

          <button
            type="button"
            onClick={() => openAddForDay(selectedDay)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E293B] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Session</span>
          </button>
        </div>
      </div>

      {/* Next Upcoming Lecture Highlight */}
      {nextLecture ? (
        <section className="rounded-lg border border-[#E5E4DF] bg-white p-5 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="font-semibold text-[#0F766E]">
                  {nextLecture.isOngoing ? 'In Progress Now' : 'Next Upcoming Lecture'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{nextLecture.relativeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatTime12h(nextLecture.slot.startTime)}–{formatTime12h(nextLecture.slot.endTime)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{nextLecture.slot.room}</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSubject(nextLecture.subject.id)}
                  className="text-lg font-semibold text-[#0F172A] hover:text-[#0F766E]"
                >
                  {nextLecture.subject.name}
                </button>
                <span className="font-mono text-xs text-[#64748B]">
                  {nextLecture.subject.code}
                </span>
              </div>
              {(() => {
                const m = subjectMetricsMap.get(nextLecture.subject.id);
                if (!m) return null;
                return (
                  <p className="text-xs text-[#475569]">
                    Current attendance:{' '}
                    <span className="font-mono font-medium tabular-nums text-[#0F172A]">
                      {formatPercentage(m.percentage)}
                    </span>{' '}
                    · <StatusText status={m.status} label={m.statusLabel} /> · {m.shortAction}
                  </p>
                );
              })()}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  recordAttendance(nextLecture.subject.id, 'attended');
                  onNotify(`Recorded attended for ${nextLecture.subject.code}.`);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#115E59] whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Mark Attended</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  recordAttendance(nextLecture.subject.id, 'missed');
                  onNotify(`Recorded missed for ${nextLecture.subject.code}.`);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Mark Missed</span>
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Priority Attendance Attention Summary */}
      {settings.showRiskWarningsInPlanner && attentionSubjects.length > 0 ? (
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E4DF] bg-[#FFFBEB]/65 px-5 py-3 text-xs text-[#475569]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-[#B45309]">Priority attendance focus:</span>
            {attentionSubjects.map((sub, i) => {
              const m = subjectMetricsMap.get(sub.id)!;
              return (
                <span key={sub.id} className="inline-flex items-center gap-1.5">
                  {i > 0 ? <span className="text-[#CBD5E1]" aria-hidden="true">/</span> : null}
                  <button
                    type="button"
                    onClick={() => onSelectSubject(sub.id)}
                    className="font-medium text-[#0F172A] hover:underline"
                  >
                    {sub.name}
                  </button>
                  <span className="font-mono tabular-nums text-[#64748B]">
                    ({formatPercentage(m.percentage)} · {m.shortAction})
                  </span>
                </span>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Timetable Grid or Day View */}
      {viewMode === 'week' ? (
        <section className="overflow-x-auto rounded-lg border border-[#E5E4DF] bg-white">
          <div
            className={`grid min-w-[900px] divide-x divide-[#E5E4DF] ${
              visibleDays.length === 6 ? 'grid-cols-6' : 'grid-cols-5'
            }`}
          >
            {visibleDays.map((day) => {
              const daySlots = slotsByDay.get(day) ?? [];
              const isToday = day === todayName;

              return (
                <div key={day} className="flex flex-col">
                  <div
                    className={`flex items-center justify-between border-b border-[#E5E4DF] px-4 py-3 ${
                      isToday ? 'bg-[#F0FDFA]/70' : 'bg-[#F8F7F4]/60'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F172A]">{day}</div>
                      <div className="text-[11px] text-[#64748B] tabular-nums">
                        {daySlots.length} {daySlots.length === 1 ? 'session' : 'sessions'}
                        {isToday ? ' · Today' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddForDay(day)}
                      aria-label={`Add session on ${day}`}
                      className="flex h-6 w-6 items-center justify-center rounded text-[#64748B] hover:bg-white hover:text-[#0F172A]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 divide-y divide-[#E5E4DF]">
                    {daySlots.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-[#94A3B8]">
                        No classes
                      </div>
                    ) : (
                      daySlots.map((slot) => {
                        const sub = subjectMap.get(slot.subjectId);
                        if (!sub) return null;
                        const metrics = subjectMetricsMap.get(sub.id);
                        const isNext = nextLecture?.slot.id === slot.id;
                        const needsAttention =
                          settings.showRiskWarningsInPlanner &&
                          metrics &&
                          (metrics.status === 'critical' ||
                            metrics.status === 'at_risk' ||
                            metrics.status === 'borderline');

                        return (
                          <div
                            key={slot.id}
                            className={`group p-3.5 transition-colors hover:bg-[#F8F7F4]/80 ${
                              isNext ? 'bg-[#F0FDFA]/50' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-[11px] font-medium tabular-nums text-[#64748B]">
                                {formatTime12h(slot.startTime)}–{formatTime12h(slot.endTime)}
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditSlot(slot)}
                                aria-label={`Edit ${sub.name} on ${day}`}
                                className="opacity-70 group-hover:opacity-100 rounded p-0.5 text-[#64748B] hover:text-[#0F172A]"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectSubject(sub.id)}
                              className="mt-1 block text-left text-xs font-semibold text-[#0F172A] hover:text-[#0F766E] leading-snug"
                            >
                              {sub.name}
                            </button>

                            <div className="mt-1 text-[11px] text-[#64748B]">
                              {sub.code} · {slot.room} · {slot.type}
                            </div>

                            {isNext ? (
                              <div className="mt-1.5 text-[11px] font-semibold text-[#0F766E]">
                                {nextLecture.isOngoing ? 'In progress now' : 'Next upcoming'}
                              </div>
                            ) : null}

                            {needsAttention && metrics ? (
                              <div className="mt-1.5 text-[11px]">
                                <StatusText status={metrics.status} label={metrics.statusLabel} />{' '}
                                <span className="text-[#64748B]">· {metrics.shortAction}</span>
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="rounded-lg border border-[#E5E4DF] bg-white">
          <div className="flex flex-wrap items-center gap-1 border-b border-[#E5E4DF] bg-[#F8F7F4]/60 px-4 py-3">
            {visibleDays.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedDay === day
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                }`}
              >
                {day}
                {day === todayName ? ' (Today)' : ''}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#E5E4DF]">
            {(slotsByDay.get(selectedDay) ?? []).length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-[#0F172A]">
                  No lectures scheduled for {selectedDay}
                </p>
                <button
                  type="button"
                  onClick={() => openAddForDay(selectedDay)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add {selectedDay} Session</span>
                </button>
              </div>
            ) : (
              (slotsByDay.get(selectedDay) ?? []).map((slot) => {
                const sub = subjectMap.get(slot.subjectId);
                if (!sub) return null;
                const metrics = subjectMetricsMap.get(sub.id);
                const isNext = nextLecture?.slot.id === slot.id;

                return (
                  <div
                    key={slot.id}
                    className={`flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      isNext ? 'bg-[#F0FDFA]/50' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                          {formatTime12h(slot.startTime)}–{formatTime12h(slot.endTime)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{slot.room}</span>
                        <span aria-hidden="true">·</span>
                        <span>{slot.type}</span>
                        {isNext ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0F766E]">Next upcoming</span>
                          </>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectSubject(sub.id)}
                        className="text-left text-base font-semibold text-[#0F172A] hover:text-[#0F766E]"
                      >
                        {sub.name}
                      </button>

                      {metrics ? (
                        <div className="text-xs text-[#475569]">
                          {sub.code} · {formatPercentage(metrics.percentage)} ·{' '}
                          <StatusText status={metrics.status} label={metrics.statusLabel} /> ·{' '}
                          {metrics.shortAction}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditSlot(slot)}
                        className="rounded-md border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE]"
                      >
                        Edit Slot
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      <ScheduleSlotModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSlot={editingSlot}
        defaultDay={modalDefaultDay}
        onSaved={onNotify}
      />
    </div>
  );
}
