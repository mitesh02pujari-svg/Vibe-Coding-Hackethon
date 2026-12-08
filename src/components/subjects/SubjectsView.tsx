import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import type { Subject } from '../../types/academic';
import { formatPercentage } from '../../lib/attendance/engine';
import { AttendanceProgressBar } from '../ui/AttendanceProgressBar';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';
import { SubjectFormModal } from './SubjectFormModal';

interface SubjectsViewProps {
  onSelectSubject: (subjectId: string) => void;
  onNotify: (msg: string) => void;
}

type SubjectFilter = 'all' | 'below' | 'safe';

export function SubjectsView({ onSelectSubject, onNotify }: SubjectsViewProps) {
  const {
    state,
    subjectMetricsMap,
    recordAttendance,
    deleteSubject,
  } = useCampusPulse();

  const [filter, setFilter] = useState<SubjectFilter>('all');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);

  const threshold = state.settings.attendanceThreshold;

  const filteredSubjects = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return state.subjects.filter((subject) => {
      const metrics = subjectMetricsMap.get(subject.id);
      if (!metrics) return false;

      if (filter === 'below') {
        if (metrics.status !== 'critical' && metrics.status !== 'at_risk') return false;
      } else if (filter === 'safe') {
        if (metrics.status !== 'safe' && metrics.status !== 'borderline') return false;
      }

      if (!normalized) return true;
      return (
        subject.name.toLowerCase().includes(normalized) ||
        subject.code.toLowerCase().includes(normalized) ||
        subject.faculty.toLowerCase().includes(normalized)
      );
    });
  }, [state.subjects, subjectMetricsMap, filter, query]);

  const counts = useMemo(() => {
    let below = 0;
    let safe = 0;
    for (const sub of state.subjects) {
      const m = subjectMetricsMap.get(sub.id);
      if (!m) continue;
      if (m.status === 'critical' || m.status === 'at_risk') below += 1;
      else if (m.status === 'safe' || m.status === 'borderline') safe += 1;
    }
    return { all: state.subjects.length, below, safe };
  }, [state.subjects, subjectMetricsMap]);

  const handleOpenAdd = () => {
    setEditingSubject(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setFormOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!deletingSubject) return;
    deleteSubject(deletingSubject.id);
    onNotify(`Deleted ${deletingSubject.name} and its timetable entries.`);
    setDeletingSubject(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subjects</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage enrolled courses, record lectures, inspect history, and track recovery against your {threshold}% target.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'below', label: `Below ${threshold}% (${counts.below})` },
              { id: 'safe', label: `Meeting Target (${counts.safe})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, code, or faculty"
            aria-label="Search subjects"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
          />
        </div>
      </div>

      {/* Subject Cards Grid / Empty States */}
      {state.subjects.length === 0 ? (
        <section className="rounded-xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-900">No subjects enrolled</p>
          <p className="mt-1 text-xs text-slate-500">
            Add your first course to start tracking conducted lectures and recovery targets.
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add First Subject</span>
          </button>
        </section>
      ) : filteredSubjects.length === 0 ? (
        <section className="rounded-xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-sm font-semibold text-slate-900">No matching subjects</p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search term or switching the attendance filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredSubjects.map((subject) => {
            const metrics = subjectMetricsMap.get(subject.id)!;
            const isBelow = metrics.status === 'critical' || metrics.status === 'at_risk';

            return (
              <article
                key={subject.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 ${
                  isBelow ? 'border-red-200/80' : 'border-slate-200/80'
                }`}
              >
                <div>
                  {/* Card Top Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectSubject(subject.id)}
                        className="text-left text-base font-semibold text-slate-900 hover:text-[#4F46E5] leading-snug"
                      >
                        {subject.name}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono font-medium text-slate-700">{subject.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{subject.faculty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{subject.weeklyLectures}/wk</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 leading-none">
                        {formatPercentage(metrics.percentage)}
                      </div>
                      <div className="mt-1.5 flex justify-end">
                        <StatusText status={metrics.status} label={metrics.statusLabel} />
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar & Attendance Numbers */}
                  <div className="mt-4 space-y-2">
                    <AttendanceProgressBar
                      percentage={metrics.percentage}
                      threshold={threshold}
                      status={metrics.status}
                      heightClass="h-2"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono tabular-nums text-slate-600">
                        {subject.attended} / {subject.conducted} attended{' '}
                        <span className="text-slate-400">({metrics.missed} missed)</span>
                      </span>
                      <span className="font-medium text-slate-700">{metrics.shortAction}</span>
                    </div>
                  </div>

                  {/* Explanation */}
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    {metrics.explanation}
                  </p>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        recordAttendance(subject.id, 'attended');
                        onNotify(`Marked attended for ${subject.code}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Attended</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        recordAttendance(subject.id, 'missed');
                        onNotify(`Marked missed for ${subject.code}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:border-red-300 hover:bg-red-50 whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Missed</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-[#EEF2FF]/60 hover:text-[#4338CA] whitespace-nowrap"
                    >
                      <History className="h-3.5 w-3.5" />
                      <span>Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(subject)}
                      aria-label={`Edit ${subject.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSubject(subject)}
                      aria-label={`Delete ${subject.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <SubjectFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingSubject={editingSubject}
        onSaved={onNotify}
      />

      <Modal
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        title="Delete Subject"
        description="This permanently removes the course, its attendance history, and linked timetable sessions."
        maxWidthClass="max-w-md"
      >
        {deletingSubject ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg bg-red-50/75 p-3.5 text-xs text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <p className="leading-relaxed">
                Are you sure you want to remove{' '}
                <span className="font-semibold text-red-950">
                  {deletingSubject.name} ({deletingSubject.code})
                </span>
                ? All recorded sessions and scheduled slots for this subject will be deleted.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingSubject(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Delete Subject
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
