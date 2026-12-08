import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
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

  // Ensure selectedDay stays valid if Saturday is toggled off
  const activeDay: DayOfWeek = visibleDays.includes(selectedDay) ? selectedDay : visibleDays[0];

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

  const renderDayAgenda = () => {
    const daySlots = slotsByDay.get(activeDay) ?? [];

    return (
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Scrollable / Wrapping Day Selector Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200/80 bg-slate-50/80 px-4 py-3">
          {visibleDays.map((day) => {
            const count = (slotsByDay.get(day) ?? []).length;
            const isSelected = activeDay === day;
            const isToday = day === todayName;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#4F46E5] font-semibold text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <span>{day}</span>
                {isToday ? (
                  <span className={isSelected ? 'text-indigo-200' : 'text-[#4F46E5]'}>
                    · Today
                  </span>
                ) : null}
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isSelected ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-slate-100">
          {daySlots.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No lectures scheduled for {activeDay}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add a lecture, lab, or tutorial slot to keep your week organized.
              </p>
              <button
                type="button"
                onClick={() => openAddForDay(activeDay)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add {activeDay} Session</span>
              </button>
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
                  className={`flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
                    isNext ? 'bg-[#EEF2FF]/45' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-slate-900">
                        <Clock className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden="true" />
                        {formatTime12h(slot.startTime)}–{formatTime12h(slot.endTime)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {slot.room}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{slot.type}</span>
                      {isNext ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#4338CA]">
                            {nextLecture.isOngoing ? 'In progress now' : 'Next upcoming'}
                          </span>
                        </>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSubject(sub.id)}
                      className="block text-left text-base font-semibold text-slate-900 hover:text-[#4F46E5]"
                    >
                      {sub.name}
                    </button>

                    {metrics ? (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                        <span className="font-mono text-slate-500">{sub.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium tabular-nums text-slate-900">
                          {formatPercentage(metrics.percentage)}
                        </span>
                        {needsAttention ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <StatusText status={metrics.status} label={metrics.statusLabel} />
                            <span aria-hidden="true">·</span>
                            <span>{metrics.shortAction}</span>
                          </>
                        ) : (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{metrics.shortAction}</span>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        recordAttendance(sub.id, 'attended');
                        onNotify(`Recorded attended for ${sub.code}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Present</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditSlot(slot)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Weekly Academic Planner</h1>
          <p className="mt-1 text-sm text-slate-600">
            Structured weekly lecture timetable linked with live attendance risk indicators.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="hidden md:inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Week Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'day'
                  ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Day Agenda
            </button>
          </div>

          <button
            type="button"
            onClick={() => openAddForDay(activeDay)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Session</span>
          </button>
        </div>
      </div>

      {/* Next Upcoming Lecture Highlight */}
      {nextLecture ? (
        <section className="rounded-xl border border-indigo-200/80 bg-[#EEF2FF]/50 p-5 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                <span className="font-semibold text-[#4338CA]">
                  {nextLecture.isOngoing ? 'In Progress Now' : 'Next Upcoming Lecture'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">{nextLecture.relativeLabel}</span>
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
                  className="text-left text-lg font-bold text-slate-900 hover:text-[#4F46E5]"
                >
                  {nextLecture.subject.name}
                </button>
                <span className="font-mono text-xs text-slate-500">
                  {nextLecture.subject.code}
                </span>
              </div>
              {(() => {
                const m = subjectMetricsMap.get(nextLecture.subject.id);
                if (!m) return null;
                return (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span>Current standing:</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatPercentage(m.percentage)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={m.status} label={m.statusLabel} />
                    <span aria-hidden="true">·</span>
                    <span>{m.shortAction}</span>
                  </div>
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[#4338CA] whitespace-nowrap"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:border-red-200 hover:bg-red-50 whitespace-nowrap"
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
        <section className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-5 py-3.5 text-xs text-slate-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-amber-900">Priority attendance focus:</span>
            {attentionSubjects.map((sub, i) => {
              const m = subjectMetricsMap.get(sub.id)!;
              return (
                <span key={sub.id} className="inline-flex items-center gap-1.5">
                  {i > 0 ? (
                    <span className="text-amber-300" aria-hidden="true">
                      ·
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onSelectSubject(sub.id)}
                    className="font-semibold text-slate-900 underline decoration-amber-300 underline-offset-2 hover:text-[#4F46E5]"
                  >
                    {sub.name}
                  </button>
                  <span className="font-mono tabular-nums text-slate-600">
                    ({formatPercentage(m.percentage)} · {m.shortAction})
                  </span>
                </span>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Mobile always gets the ergonomic Day Agenda; Desktop switches between Week Grid & Day Agenda */}
      <div className={viewMode === 'week' ? 'md:hidden' : 'block'}>{renderDayAgenda()}</div>

      {viewMode === 'week' ? (
        <section className="hidden md:block overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div
            className={`grid min-w-[860px] divide-x divide-slate-200/80 ${
              visibleDays.length === 6 ? 'grid-cols-6' : 'grid-cols-5'
            }`}
          >
            {visibleDays.map((day) => {
              const daySlots = slotsByDay.get(day) ?? [];
              const isToday = day === todayName;

              return (
                <div key={day} className="flex flex-col">
                  <div
                    className={`flex items-center justify-between border-b border-slate-200/80 px-4 py-3.5 ${
                      isToday ? 'bg-[#EEF2FF]/70' : 'bg-slate-50/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <span>{day}</span>
                        {isToday ? (
                          <span className="text-[11px] font-semibold text-[#4F46E5]">· Today</span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {daySlots.length} {daySlots.length === 1 ? 'session' : 'sessions'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddForDay(day)}
                      aria-label={`Add session on ${day}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-[#4F46E5] hover:shadow-2xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 divide-y divide-slate-100">
                    {daySlots.length === 0 ? (
                      <div className="flex flex-col items-center justify-center px-3 py-10 text-center">
                        <span className="text-xs text-slate-400">No classes</span>
                        <button
                          type="button"
                          onClick={() => openAddForDay(day)}
                          className="mt-2 text-[11px] font-medium text-[#4F46E5] hover:underline"
                        >
                          + Add slot
                        </button>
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
                            className={`group p-3.5 transition-colors hover:bg-slate-50/90 ${
                              isNext ? 'bg-[#EEF2FF]/45' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-600">
                                {formatTime12h(slot.startTime)}–{formatTime12h(slot.endTime)}
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditSlot(slot)}
                                aria-label={`Edit ${sub.name} on ${day}`}
                                className="rounded-md p-1 text-slate-400 opacity-70 transition-opacity group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-800"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectSubject(sub.id)}
                              className="mt-1 block text-left text-xs font-semibold text-slate-900 hover:text-[#4F46E5] leading-snug"
                            >
                              {sub.name}
                            </button>

                            <div className="mt-1 text-[11px] text-slate-500">
                              <span className="font-mono">{sub.code}</span> · {slot.room} · {slot.type}
                            </div>

                            {isNext ? (
                              <div className="mt-2 text-[11px] font-semibold text-[#4338CA]">
                                {nextLecture.isOngoing ? 'In progress now' : 'Next upcoming'}
                              </div>
                            ) : null}

                            {needsAttention && metrics ? (
                              <div className="mt-2 space-y-0.5 text-[11px]">
                                <StatusText status={metrics.status} label={metrics.statusLabel} />
                                <div className="text-slate-500">{metrics.shortAction}</div>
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
      ) : null}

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
