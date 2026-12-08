import { useMemo, useState } from 'react';
import {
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
import { Modal } from '../ui/Modal';
import { getProgressBarColor, StatusText } from '../ui/StatusText';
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Subjects</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage enrolled courses, record lectures, inspect history, and view exact recovery math against your {threshold}% target.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-md bg-[#ECEBE6] p-1 self-start">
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
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, code, or faculty"
            aria-label="Search subjects"
            className="w-full rounded-md border border-[#E5E4DF] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
          />
        </div>
      </div>

      {/* Subjects Ledger Table */}
      <section className="rounded-lg border border-[#E5E4DF] bg-white">
        {state.subjects.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">No subjects enrolled</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Add your first subject to start tracking conducted and attended lectures.
            </p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Subject</span>
            </button>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No matching subjects</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try clearing your search or switching the attendance filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setQuery('');
              }}
              className="mt-3 rounded-md border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E4DF]">
            {filteredSubjects.map((subject) => {
              const metrics = subjectMetricsMap.get(subject.id)!;
              const pctWidth = Math.min(100, Math.max(0, metrics.percentage ?? 0));

              return (
                <div
                  key={subject.id}
                  className="p-5 sm:px-6 transition-colors hover:bg-[#F8F7F4]/50"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    {/* Left: Course Identity & Explanation */}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <button
                          type="button"
                          onClick={() => onSelectSubject(subject.id)}
                          className="text-left text-base font-semibold text-[#0F172A] hover:text-[#0F766E]"
                        >
                          {subject.name}
                        </button>
                        <StatusText status={metrics.status} label={metrics.statusLabel} />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                        <span className="font-mono">{subject.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{subject.faculty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {subject.weeklyLectures} lectures/week
                        </span>
                      </div>

                      <p className="text-sm text-[#475569] leading-relaxed max-w-2xl">
                        {metrics.explanation}
                      </p>
                    </div>

                    {/* Right: Metrics & Actions */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end shrink-0">
                      <div className="flex items-center gap-5">
                        <div className="text-left sm:text-right">
                          <div className="text-xs text-[#64748B]">Conducted / Attended</div>
                          <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#0F172A]">
                            {subject.attended} / {subject.conducted}{' '}
                            <span className="text-xs text-[#64748B]">
                              ({metrics.missed} missed)
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                            {formatPercentage(metrics.percentage)}
                          </div>
                          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-[#ECEBE6]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pctWidth}%`,
                                backgroundColor: getProgressBarColor(metrics.status),
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            recordAttendance(subject.id, 'attended');
                            onNotify(`Marked attended for ${subject.code}.`);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F766E] hover:border-[#0F766E]/40 hover:bg-[#F0FDFA] whitespace-nowrap"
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
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:border-[#B91C1C]/40 hover:bg-[#FEF2F2] whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Missed</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectSubject(subject.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E5E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE] whitespace-nowrap"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>History</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(subject)}
                          aria-label={`Edit ${subject.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E4DF] bg-white text-[#475569] hover:bg-[#F3F2EE] hover:text-[#0F172A]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSubject(subject)}
                          aria-label={`Delete ${subject.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E4DF] bg-white text-[#475569] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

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
            <p className="text-sm text-[#475569]">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-[#0F172A]">
                {deletingSubject.name} ({deletingSubject.code})
              </span>
              ?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingSubject(null)}
                className="rounded-md border border-[#E5E4DF] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8F7F4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-md bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white hover:bg-[#991B1B]"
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
