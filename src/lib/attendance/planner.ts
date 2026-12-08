import type { DayOfWeek, ScheduleSlot, Subject } from '../../types/academic';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const JS_DAY_TO_NAME: Record<number, DayOfWeek | 'Sunday'> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

export function timeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function formatTime12h(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function sortSlotsByTime(slots: ScheduleSlot[]): ScheduleSlot[] {
  return [...slots].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
}

export function detectScheduleConflict(
  candidate: Omit<ScheduleSlot, 'id'>,
  existingSlots: ScheduleSlot[],
  excludeId?: string
): ScheduleSlot | null {
  const startA = timeToMinutes(candidate.startTime);
  const endA = timeToMinutes(candidate.endTime);

  for (const slot of existingSlots) {
    if (excludeId && slot.id === excludeId) continue;
    if (slot.day !== candidate.day) continue;
    const startB = timeToMinutes(slot.startTime);
    const endB = timeToMinutes(slot.endTime);
    if (startA < endB && startB < endA) {
      return slot;
    }
  }
  return null;
}

export interface UpcomingLecture {
  slot: ScheduleSlot;
  subject: Subject;
  dayOffset: number; // 0 = today, 1 = tomorrow, etc.
  isToday: boolean;
  isOngoing: boolean;
  relativeLabel: string;
}

/**
 * Finds the next upcoming (or currently active) lecture relative to `now`,
 * returning a sorted list of upcoming lectures across the week.
 */
export function getUpcomingLectures(
  schedule: ScheduleSlot[],
  subjects: Subject[],
  now: Date = new Date(),
  limit = 6
): UpcomingLecture[] {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const currentJsDay = now.getDay(); // 0=Sun..6=Sat
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const dayNameToJs: Record<DayOfWeek, number> = {
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  const candidates: Array<UpcomingLecture & { sortKey: number }> = [];

  for (const slot of schedule) {
    const subject = subjectMap.get(slot.subjectId);
    if (!subject) continue;

    const slotJsDay = dayNameToJs[slot.day];
    const startMin = timeToMinutes(slot.startTime);
    const endMin = timeToMinutes(slot.endTime);

    let dayOffset = (slotJsDay - currentJsDay + 7) % 7;
    let isOngoing = false;

    if (dayOffset === 0) {
      if (currentMinutes >= startMin && currentMinutes < endMin) {
        isOngoing = true;
      } else if (currentMinutes >= endMin) {
        // Already passed today -> occurs next week
        dayOffset = 7;
      }
    }

    const sortKey = dayOffset * 1440 + startMin;
    let relativeLabel: string = slot.day;
    if (isOngoing) {
      relativeLabel = 'In progress now';
    } else if (dayOffset === 0) {
      relativeLabel = 'Today';
    } else if (dayOffset === 1) {
      relativeLabel = 'Tomorrow';
    } else if (dayOffset === 7) {
      relativeLabel = `Next ${slot.day}`;
    }

    candidates.push({
      slot,
      subject,
      dayOffset,
      isToday: dayOffset === 0,
      isOngoing,
      relativeLabel,
      sortKey,
    });
  }

  return candidates
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(0, limit)
    .map(({ sortKey: _sortKey, ...item }) => item);
}

export function getTodayDayName(now: Date = new Date()): DayOfWeek | 'Sunday' {
  return JS_DAY_TO_NAME[now.getDay()] ?? 'Monday';
}
