import type {
  AttendanceRecord,
  CampusPulseState,
  DayOfWeek,
  ScheduleSlot,
  SessionType,
  StudentSettings,
  Subject,
} from '../../types/academic';
import { sanitizeAttendancePair, sanitizeThreshold } from '../attendance/engine';
import { DAYS_OF_WEEK } from '../attendance/planner';
import {
  createDefaultSettings,
  createSeedState,
  STORAGE_SCHEMA_VERSION,
} from './seedData';

const STORAGE_KEY = 'campuspulse:academic_state:v1';

/**
 * Abstract repository contract to make future Supabase or backend migration seamless.
 */
export interface AcademicStorageRepository {
  load(): CampusPulseState;
  save(state: CampusPulseState): boolean;
  reset(): { ok: true; state: CampusPulseState } | { ok: false; error: string };
  exportJson(state: CampusPulseState): string;
  parseAndValidateImport(rawJson: string): { ok: true; state: CampusPulseState } | { ok: false; error: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeSettings(raw: unknown): StudentSettings {
  const defaults = createDefaultSettings();
  if (!isRecord(raw)) return defaults;

  const studentName =
    typeof raw.studentName === 'string' && raw.studentName.trim().length > 0
      ? raw.studentName.trim().slice(0, 80)
      : defaults.studentName;

  const collegeName =
    typeof raw.collegeName === 'string' && raw.collegeName.trim().length > 0
      ? raw.collegeName.trim().slice(0, 120)
      : defaults.collegeName;

  const department =
    typeof raw.department === 'string' && raw.department.trim().length > 0
      ? raw.department.trim().slice(0, 120)
      : defaults.department;

  const semester =
    typeof raw.semester === 'string' && raw.semester.trim().length > 0
      ? raw.semester.trim().slice(0, 40)
      : defaults.semester;

  const totalSemesterWeeks =
    typeof raw.totalSemesterWeeks === 'number' && Number.isFinite(raw.totalSemesterWeeks)
      ? Math.max(4, Math.min(30, Math.round(raw.totalSemesterWeeks)))
      : defaults.totalSemesterWeeks;

  const currentAcademicWeek =
    typeof raw.currentAcademicWeek === 'number' && Number.isFinite(raw.currentAcademicWeek)
      ? Math.max(1, Math.min(totalSemesterWeeks, Math.round(raw.currentAcademicWeek)))
      : defaults.currentAcademicWeek;

  const attendanceThreshold =
    typeof raw.attendanceThreshold === 'number'
      ? sanitizeThreshold(raw.attendanceThreshold)
      : defaults.attendanceThreshold;

  return {
    studentName,
    collegeName,
    department,
    semester,
    currentAcademicWeek,
    totalSemesterWeeks,
    attendanceThreshold,
    showRiskWarningsInPlanner:
      typeof raw.showRiskWarningsInPlanner === 'boolean'
        ? raw.showRiskWarningsInPlanner
        : defaults.showRiskWarningsInPlanner,
    includeSaturdayInTimetable:
      typeof raw.includeSaturdayInTimetable === 'boolean'
        ? raw.includeSaturdayInTimetable
        : defaults.includeSaturdayInTimetable,
  };
}

function sanitizeHistory(raw: unknown): AttendanceRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: AttendanceRecord[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const status = item.status === 'attended' || item.status === 'missed' ? item.status : null;
    if (!status) continue;
    const date =
      typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ? item.date
        : new Date().toISOString().slice(0, 10);
    valid.push({
      id: typeof item.id === 'string' && item.id ? item.id : `rec-${Math.random().toString(36).slice(2, 10)}`,
      date,
      status,
      topic: typeof item.topic === 'string' ? item.topic.trim().slice(0, 140) : undefined,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    });
  }
  return valid;
}

function sanitizeSubjects(raw: unknown): Subject[] {
  if (!Array.isArray(raw)) return [];
  const nowIso = new Date().toISOString();
  const valid: Subject[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name) continue;

    const conductedRaw = typeof item.conducted === 'number' ? item.conducted : 0;
    const attendedRaw = typeof item.attended === 'number' ? item.attended : 0;
    const pair = sanitizeAttendancePair(attendedRaw, conductedRaw);

    const weeklyLectures =
      typeof item.weeklyLectures === 'number' && Number.isFinite(item.weeklyLectures)
        ? Math.max(1, Math.min(20, Math.round(item.weeklyLectures)))
        : 3;

    valid.push({
      id: typeof item.id === 'string' && item.id ? item.id : `sub-${Math.random().toString(36).slice(2, 10)}`,
      name: name.slice(0, 90),
      code:
        typeof item.code === 'string' && item.code.trim()
          ? item.code.trim().toUpperCase().slice(0, 16)
          : 'COURSE',
      faculty:
        typeof item.faculty === 'string' && item.faculty.trim()
          ? item.faculty.trim().slice(0, 80)
          : 'Faculty TBA',
      weeklyLectures,
      conducted: pair.total,
      attended: pair.attended,
      history: sanitizeHistory(item.history),
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : nowIso,
    });
  }

  return valid;
}

function sanitizeSchedule(raw: unknown, validSubjectIds: Set<string>): ScheduleSlot[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set<SessionType>(['Lecture', 'Lab', 'Tutorial']);
  const validDays = new Set<DayOfWeek>(DAYS_OF_WEEK);
  const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

  const slots: ScheduleSlot[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    if (typeof item.subjectId !== 'string' || !validSubjectIds.has(item.subjectId)) continue;
    if (typeof item.day !== 'string' || !validDays.has(item.day as DayOfWeek)) continue;
    if (
      typeof item.startTime !== 'string' ||
      typeof item.endTime !== 'string' ||
      !timePattern.test(item.startTime) ||
      !timePattern.test(item.endTime)
    ) {
      continue;
    }

    slots.push({
      id: typeof item.id === 'string' && item.id ? item.id : `slot-${Math.random().toString(36).slice(2, 10)}`,
      subjectId: item.subjectId,
      day: item.day as DayOfWeek,
      startTime: item.startTime,
      endTime: item.endTime,
      room: typeof item.room === 'string' ? item.room.trim().slice(0, 40) : 'TBA',
      type: validTypes.has(item.type as SessionType) ? (item.type as SessionType) : 'Lecture',
    });
  }

  return slots;
}

export function validateAndMigrateState(raw: unknown): CampusPulseState | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.subjects)) return null;

  const settings = sanitizeSettings(raw.settings);
  const subjects = sanitizeSubjects(raw.subjects);
  const subjectIdSet = new Set(subjects.map((s) => s.id));
  const schedule = sanitizeSchedule(raw.schedule, subjectIdSet);

  return {
    version: STORAGE_SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    settings,
    subjects,
    schedule,
  };
}

class LocalStorageAcademicRepository implements AcademicStorageRepository {
  private canUseStorage(): boolean {
    try {
      return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  load(): CampusPulseState {
    if (!this.canUseStorage()) {
      return createSeedState();
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        this.save(seed);
        return seed;
      }

      const parsed: unknown = JSON.parse(raw);
      const validated = validateAndMigrateState(parsed);
      if (!validated) {
        const seed = createSeedState();
        this.save(seed);
        return seed;
      }

      return validated;
    } catch {
      const seed = createSeedState();
      this.save(seed);
      return seed;
    }
  }

  save(state: CampusPulseState): boolean {
    if (!this.canUseStorage()) return true;
    try {
      const payload: CampusPulseState = {
        ...state,
        version: STORAGE_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
      const serialized = JSON.stringify(payload);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      return true;
    } catch {
      return false;
    }
  }

  reset(): { ok: true; state: CampusPulseState } | { ok: false; error: string } {
    const freshSeed = createSeedState();
    const validated = validateAndMigrateState(freshSeed);
    if (!validated) {
      return {
        ok: false,
        error: 'Failed to prepare the official demo dataset. Existing data was not modified.',
      };
    }

    const saved = this.save(validated);
    if (!saved) {
      return {
        ok: false,
        error: 'Could not write demo data to browser storage. Existing data was not modified.',
      };
    }

    return { ok: true, state: validated };
  }

  exportJson(state: CampusPulseState): string {
    return JSON.stringify(state, null, 2);
  }

  parseAndValidateImport(
    rawJson: string
  ): { ok: true; state: CampusPulseState } | { ok: false; error: string } {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      const validated = validateAndMigrateState(parsed);
      if (!validated) {
        return {
          ok: false,
          error: 'Backup file is missing required CampusPulse subjects or settings structure.',
        };
      }
      return { ok: true, state: validated };
    } catch {
      return {
        ok: false,
        error: 'Invalid JSON file. Please select a valid CampusPulse backup export.',
      };
    }
  }
}

export const academicRepository: AcademicStorageRepository =
  new LocalStorageAcademicRepository();
