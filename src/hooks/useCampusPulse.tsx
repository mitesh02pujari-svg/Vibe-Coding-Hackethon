import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AttendanceEntryStatus,
  AttendanceMetrics,
  AttendanceRecord,
  CampusPulseState,
  OverallSummary,
  Recommendation,
  ScheduleSlot,
  StudentSettings,
  Subject,
  WeeklyTrendPoint,
} from '../types/academic';
import {
  computeOverallSummary,
  computeWeeklyTrends,
  evaluateSubjectAttendance,
  sanitizeThreshold,
  validateAttendanceInputs,
} from '../lib/attendance/engine';
import { generateRecommendations } from '../lib/attendance/recommendations';
import { detectScheduleConflict, timeToMinutes } from '../lib/attendance/planner';
import { academicRepository } from '../lib/storage/repository';

export interface SubjectInput {
  name: string;
  code: string;
  faculty: string;
  weeklyLectures: number;
  conducted: number;
  attended: number;
}

export interface ActionFeedback {
  ok: boolean;
  error?: string;
}

interface CampusPulseContextValue {
  state: CampusPulseState;
  summary: OverallSummary;
  subjectMetricsMap: Map<string, AttendanceMetrics>;
  recommendations: Recommendation[];
  weeklyTrends: WeeklyTrendPoint[];
  addSubject: (input: SubjectInput) => ActionFeedback;
  updateSubject: (id: string, input: SubjectInput) => ActionFeedback;
  deleteSubject: (id: string) => void;
  recordAttendance: (
    subjectId: string,
    status: AttendanceEntryStatus,
    options?: { date?: string; topic?: string }
  ) => ActionFeedback;
  deleteAttendanceRecord: (subjectId: string, recordId: string) => void;
  addScheduleSlot: (slot: Omit<ScheduleSlot, 'id'>) => ActionFeedback;
  updateScheduleSlot: (id: string, slot: Omit<ScheduleSlot, 'id'>) => ActionFeedback;
  deleteScheduleSlot: (id: string) => void;
  updateSettings: (partial: Partial<StudentSettings>) => ActionFeedback;
  resetDemoData: () => ActionFeedback;
  exportBackup: () => string;
  importBackup: (rawJson: string) => ActionFeedback;
}

const CampusPulseContext = createContext<CampusPulseContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CampusPulseProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CampusPulseState>(() => academicRepository.load());

  useEffect(() => {
    academicRepository.save(state);
  }, [state]);

  const threshold = state.settings.attendanceThreshold;

  const subjectMetricsMap = useMemo(() => {
    const map = new Map<string, AttendanceMetrics>();
    for (const subject of state.subjects) {
      map.set(subject.id, evaluateSubjectAttendance(subject, threshold));
    }
    return map;
  }, [state.subjects, threshold]);

  const summary = useMemo(
    () => computeOverallSummary(state.subjects, threshold),
    [state.subjects, threshold]
  );

  const recommendations = useMemo(
    () => generateRecommendations(state.subjects, threshold),
    [state.subjects, threshold]
  );

  const weeklyTrends = useMemo(() => computeWeeklyTrends(state.subjects), [state.subjects]);

  const addSubject = useCallback(
    (input: SubjectInput): ActionFeedback => {
      const name = input.name.trim();
      const code = input.code.trim().toUpperCase();
      const faculty = input.faculty.trim();

      if (!name) return { ok: false, error: 'Subject name is required.' };
      if (!code) return { ok: false, error: 'Course code is required.' };
      if (!faculty) return { ok: false, error: 'Faculty name is required.' };
      if (!Number.isInteger(input.weeklyLectures) || input.weeklyLectures < 1 || input.weeklyLectures > 20) {
        return { ok: false, error: 'Weekly lectures must be a whole number between 1 and 20.' };
      }

      const check = validateAttendanceInputs(input.attended, input.conducted, threshold);
      if (!check.valid) return { ok: false, error: check.error };

      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);

      // Seed initial baseline history records if initial conducted > 0 so trends remain consistent
      const initialHistory: AttendanceRecord[] = [];
      for (let i = 0; i < input.conducted; i += 1) {
        const status: AttendanceEntryStatus = i < input.attended ? 'attended' : 'missed';
        initialHistory.push({
          id: makeId('rec'),
          date: todayStr,
          status,
          topic: 'Baseline imported lecture record',
          createdAt: nowIso,
        });
      }

      const newSubject: Subject = {
        id: makeId('sub'),
        name,
        code,
        faculty,
        weeklyLectures: input.weeklyLectures,
        conducted: input.conducted,
        attended: input.attended,
        history: initialHistory,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        updatedAt: nowIso,
        subjects: [...prev.subjects, newSubject],
      }));

      return { ok: true };
    },
    [threshold]
  );

  const updateSubject = useCallback(
    (id: string, input: SubjectInput): ActionFeedback => {
      const name = input.name.trim();
      const code = input.code.trim().toUpperCase();
      const faculty = input.faculty.trim();

      if (!name) return { ok: false, error: 'Subject name is required.' };
      if (!code) return { ok: false, error: 'Course code is required.' };
      if (!faculty) return { ok: false, error: 'Faculty name is required.' };
      if (!Number.isInteger(input.weeklyLectures) || input.weeklyLectures < 1 || input.weeklyLectures > 20) {
        return { ok: false, error: 'Weekly lectures must be a whole number between 1 and 20.' };
      }

      const check = validateAttendanceInputs(input.attended, input.conducted, threshold);
      if (!check.valid) return { ok: false, error: check.error };

      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        updatedAt: nowIso,
        subjects: prev.subjects.map((sub) =>
          sub.id === id
            ? {
                ...sub,
                name,
                code,
                faculty,
                weeklyLectures: input.weeklyLectures,
                conducted: input.conducted,
                attended: input.attended,
                updatedAt: nowIso,
              }
            : sub
        ),
      }));

      return { ok: true };
    },
    [threshold]
  );

  const deleteSubject = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      updatedAt: nowIso,
      subjects: prev.subjects.filter((s) => s.id !== id),
      schedule: prev.schedule.filter((slot) => slot.subjectId !== id),
    }));
  }, []);

  const recordAttendance = useCallback(
    (
      subjectId: string,
      status: AttendanceEntryStatus,
      options?: { date?: string; topic?: string }
    ): ActionFeedback => {
      const nowIso = new Date().toISOString();
      const date =
        options?.date && /^\d{4}-\d{2}-\d{2}$/.test(options.date)
          ? options.date
          : nowIso.slice(0, 10);

      const entry: AttendanceRecord = {
        id: makeId('rec'),
        date,
        status,
        topic: options?.topic?.trim() ? options.topic.trim().slice(0, 140) : undefined,
        createdAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        updatedAt: nowIso,
        subjects: prev.subjects.map((sub) => {
          if (sub.id !== subjectId) return sub;
          const nextConducted = sub.conducted + 1;
          const nextAttended = status === 'attended' ? sub.attended + 1 : sub.attended;
          return {
            ...sub,
            conducted: nextConducted,
            attended: nextAttended,
            history: [entry, ...sub.history],
            updatedAt: nowIso,
          };
        }),
      }));

      return { ok: true };
    },
    []
  );

  const deleteAttendanceRecord = useCallback((subjectId: string, recordId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      updatedAt: nowIso,
      subjects: prev.subjects.map((sub) => {
        if (sub.id !== subjectId) return sub;
        const target = sub.history.find((r) => r.id === recordId);
        if (!target) return sub;
        const nextConducted = Math.max(0, sub.conducted - 1);
        const nextAttended = Math.max(
          0,
          Math.min(
            nextConducted,
            target.status === 'attended' ? sub.attended - 1 : sub.attended
          )
        );
        return {
          ...sub,
          conducted: nextConducted,
          attended: nextAttended,
          history: sub.history.filter((r) => r.id !== recordId),
          updatedAt: nowIso,
        };
      }),
    }));
  }, []);

  const addScheduleSlot = useCallback(
    (slot: Omit<ScheduleSlot, 'id'>): ActionFeedback => {
      if (!slot.subjectId) return { ok: false, error: 'Please select a subject.' };
      if (timeToMinutes(slot.endTime) <= timeToMinutes(slot.startTime)) {
        return { ok: false, error: 'End time must be later than start time.' };
      }

      const conflict = detectScheduleConflict(slot, state.schedule);
      if (conflict) {
        return {
          ok: false,
          error: `Time overlaps with an existing ${conflict.day} session (${conflict.startTime}–${conflict.endTime}).`,
        };
      }

      const newSlot: ScheduleSlot = {
        ...slot,
        id: makeId('slot'),
        room: slot.room.trim() || 'TBA',
      };

      setState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        schedule: [...prev.schedule, newSlot],
      }));

      return { ok: true };
    },
    [state.schedule]
  );

  const updateScheduleSlot = useCallback(
    (id: string, slot: Omit<ScheduleSlot, 'id'>): ActionFeedback => {
      if (!slot.subjectId) return { ok: false, error: 'Please select a subject.' };
      if (timeToMinutes(slot.endTime) <= timeToMinutes(slot.startTime)) {
        return { ok: false, error: 'End time must be later than start time.' };
      }

      const conflict = detectScheduleConflict(slot, state.schedule, id);
      if (conflict) {
        return {
          ok: false,
          error: `Time overlaps with an existing ${conflict.day} session (${conflict.startTime}–${conflict.endTime}).`,
        };
      }

      setState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        schedule: prev.schedule.map((s) =>
          s.id === id ? { ...slot, id, room: slot.room.trim() || 'TBA' } : s
        ),
      }));

      return { ok: true };
    },
    [state.schedule]
  );

  const deleteScheduleSlot = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      schedule: prev.schedule.filter((s) => s.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<StudentSettings>): ActionFeedback => {
    if (
      partial.attendanceThreshold !== undefined &&
      (!Number.isFinite(partial.attendanceThreshold) ||
        partial.attendanceThreshold < 1 ||
        partial.attendanceThreshold > 100)
    ) {
      return { ok: false, error: 'Attendance threshold must be between 1% and 100%.' };
    }

    setState((prev) => {
      const nextTotalWeeks =
        partial.totalSemesterWeeks !== undefined
          ? Math.max(4, Math.min(30, Math.round(partial.totalSemesterWeeks)))
          : prev.settings.totalSemesterWeeks;

      const nextWeek =
        partial.currentAcademicWeek !== undefined
          ? Math.max(1, Math.min(nextTotalWeeks, Math.round(partial.currentAcademicWeek)))
          : Math.min(prev.settings.currentAcademicWeek, nextTotalWeeks);

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        settings: {
          ...prev.settings,
          ...partial,
          totalSemesterWeeks: nextTotalWeeks,
          currentAcademicWeek: nextWeek,
          attendanceThreshold:
            partial.attendanceThreshold !== undefined
              ? sanitizeThreshold(partial.attendanceThreshold)
              : prev.settings.attendanceThreshold,
        },
      };
    });

    return { ok: true };
  }, []);

  const resetDemoData = useCallback((): ActionFeedback => {
    const result = academicRepository.reset();
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setState(result.state);
    return { ok: true };
  }, []);

  const exportBackup = useCallback(() => academicRepository.exportJson(state), [state]);

  const importBackup = useCallback((rawJson: string): ActionFeedback => {
    const result = academicRepository.parseAndValidateImport(rawJson);
    if (!result.ok) return { ok: false, error: result.error };
    setState(result.state);
    return { ok: true };
  }, []);

  const value = useMemo<CampusPulseContextValue>(
    () => ({
      state,
      summary,
      subjectMetricsMap,
      recommendations,
      weeklyTrends,
      addSubject,
      updateSubject,
      deleteSubject,
      recordAttendance,
      deleteAttendanceRecord,
      addScheduleSlot,
      updateScheduleSlot,
      deleteScheduleSlot,
      updateSettings,
      resetDemoData,
      exportBackup,
      importBackup,
    }),
    [
      state,
      summary,
      subjectMetricsMap,
      recommendations,
      weeklyTrends,
      addSubject,
      updateSubject,
      deleteSubject,
      recordAttendance,
      deleteAttendanceRecord,
      addScheduleSlot,
      updateScheduleSlot,
      deleteScheduleSlot,
      updateSettings,
      resetDemoData,
      exportBackup,
      importBackup,
    ]
  );

  return <CampusPulseContext.Provider value={value}>{children}</CampusPulseContext.Provider>;
}

export function useCampusPulse(): CampusPulseContextValue {
  const ctx = useContext(CampusPulseContext);
  if (!ctx) {
    throw new Error('useCampusPulse must be used inside CampusPulseProvider.');
  }
  return ctx;
}
