import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  RotateCcw,
  Sliders,
  Upload,
  User,
} from 'lucide-react';
import { useCampusPulse } from '../../hooks/useCampusPulse';
import { Modal } from '../ui/Modal';

interface SettingsViewProps {
  onNotify: (msg: string) => void;
}

const THRESHOLD_PRESETS = [65, 70, 75, 80, 85, 90, 100];

export function SettingsView({ onNotify }: SettingsViewProps) {
  const {
    state,
    updateSettings,
    resetDemoData,
    exportBackup,
    importBackup,
  } = useCampusPulse();

  const [studentName, setStudentName] = useState(state.settings.studentName);
  const [collegeName, setCollegeName] = useState(state.settings.collegeName);
  const [department, setDepartment] = useState(state.settings.department);
  const [semester, setSemester] = useState(state.settings.semester);
  const [currentAcademicWeek, setCurrentAcademicWeek] = useState(
    String(state.settings.currentAcademicWeek)
  );
  const [totalSemesterWeeks, setTotalSemesterWeeks] = useState(
    String(state.settings.totalSemesterWeeks)
  );
  const [threshold, setThreshold] = useState(state.settings.attendanceThreshold);
  const [showRiskWarnings, setShowRiskWarnings] = useState(
    state.settings.showRiskWarningsInPlanner
  );
  const [includeSaturday, setIncludeSaturday] = useState(
    state.settings.includeSaturdayInTimetable
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setStudentName(state.settings.studentName);
    setCollegeName(state.settings.collegeName);
    setDepartment(state.settings.department);
    setSemester(state.settings.semester);
    setCurrentAcademicWeek(String(state.settings.currentAcademicWeek));
    setTotalSemesterWeeks(String(state.settings.totalSemesterWeeks));
    setThreshold(state.settings.attendanceThreshold);
    setShowRiskWarnings(state.settings.showRiskWarningsInPlanner);
    setIncludeSaturday(state.settings.includeSaturdayInTimetable);
  }, [state.settings]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!studentName.trim() || !collegeName.trim()) {
      setFormError('Student name and college name cannot be empty.');
      return;
    }

    const totalWks = Number(totalSemesterWeeks);
    const curWk = Number(currentAcademicWeek);
    if (!Number.isInteger(totalWks) || totalWks < 4 || totalWks > 30) {
      setFormError('Total semester weeks must be a whole number between 4 and 30.');
      return;
    }
    if (!Number.isInteger(curWk) || curWk < 1 || curWk > totalWks) {
      setFormError(`Current academic week must be between 1 and ${totalWks}.`);
      return;
    }

    const res = updateSettings({
      studentName: studentName.trim(),
      collegeName: collegeName.trim(),
      department: department.trim() || state.settings.department,
      semester: semester.trim() || state.settings.semester,
      currentAcademicWeek: curWk,
      totalSemesterWeeks: totalWks,
      attendanceThreshold: threshold,
      showRiskWarningsInPlanner: showRiskWarnings,
      includeSaturdayInTimetable: includeSaturday,
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Unable to save settings.');
      return;
    }

    onNotify('Saved academic profile and preferences.');
  };

  const handleThresholdInstantUpdate = (nextValue: number) => {
    const clamped = Math.max(1, Math.min(100, nextValue));
    setThreshold(clamped);
    updateSettings({ attendanceThreshold: clamped });
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campuspulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Exported CampusPulse JSON backup.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackup(text);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not import backup file.');
      } else {
        setFormError(null);
        onNotify('Restored academic records from JSON backup.');
      }
    } catch {
      setFormError('Failed to read selected file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmReset = () => {
    const res = resetDemoData();
    setResetModalOpen(false);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not restore demo data.');
      return;
    }
    setFormError(null);
    onNotify('Demo data restored successfully.');
  };

  return (
    <div className="max-w-4xl space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure your student profile, institutional attendance policy, planner preferences, and local data backups.
        </p>
      </div>

      {formError ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Student Profile Section */}
        <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <User className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Student Profile</h2>
                <p className="text-xs text-slate-500">
                  Displayed across your dashboard greeting and academic overview
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-400">
              Demo account · Sample data
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-semibold text-slate-700">
                Student Full Name
              </label>
              <input
                id="set-name"
                type="text"
                required
                maxLength={80}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-college" className="block text-xs font-semibold text-slate-700">
                College / University Name
              </label>
              <input
                id="set-college"
                type="text"
                required
                maxLength={120}
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-dept" className="block text-xs font-semibold text-slate-700">
                Program &amp; Department
              </label>
              <input
                id="set-dept"
                type="text"
                maxLength={120}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-semester" className="block text-xs font-semibold text-slate-700">
                Current Term / Semester
              </label>
              <input
                id="set-semester"
                type="text"
                maxLength={40}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-week" className="block text-xs font-semibold text-slate-700">
                Current Academic Week
              </label>
              <input
                id="set-week"
                type="number"
                min={1}
                max={30}
                value={currentAcademicWeek}
                onChange={(e) => setCurrentAcademicWeek(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-total-weeks" className="block text-xs font-semibold text-slate-700">
                Total Semester Weeks
              </label>
              <input
                id="set-total-weeks"
                type="number"
                min={4}
                max={30}
                value={totalSemesterWeeks}
                onChange={(e) => setTotalSemesterWeeks(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Attendance Threshold & Academic Preferences */}
        <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-200/80 px-6 py-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
              <Sliders className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Attendance Policy &amp; Preferences
              </h2>
              <p className="text-xs text-slate-500">
                Updating the minimum threshold immediately recalculates recovery targets across all views
              </p>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="set-threshold" className="text-xs font-semibold text-slate-700">
                  Required Attendance Threshold
                </label>
                <span className="font-mono text-xl font-bold tabular-nums text-[#4F46E5]">
                  {threshold}%
                </span>
              </div>
              <input
                id="set-threshold"
                type="range"
                min={50}
                max={100}
                step={1}
                value={threshold}
                onChange={(e) => handleThresholdInstantUpdate(Number(e.target.value))}
                className="mt-3 w-full accent-[#4F46E5]"
              />
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {THRESHOLD_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleThresholdInstantUpdate(preset)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                      threshold === preset
                        ? 'border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
              {threshold === 100 ? (
                <p className="mt-2.5 text-xs text-amber-700">
                  At a 100% threshold, any subject with even one recorded absence cannot mathematically recover to 100% and will be flagged accordingly.
                </p>
              ) : null}
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-200/80 pt-2">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Highlight attendance risk in Weekly Planner
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    Annotate timetable sessions for subjects below threshold or with zero absence cushion.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showRiskWarnings}
                  aria-label="Highlight attendance risk in Weekly Planner"
                  onClick={() => {
                    const next = !showRiskWarnings;
                    setShowRiskWarnings(next);
                    updateSettings({ showRiskWarningsInPlanner: next });
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    showRiskWarnings ? 'bg-[#4F46E5]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      showRiskWarnings ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Include Saturday in weekly timetable
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    Show Saturday sessions alongside Monday through Friday in the planner grid.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeSaturday}
                  aria-label="Include Saturday in weekly timetable"
                  onClick={() => {
                    const next = !includeSaturday;
                    setIncludeSaturday(next);
                    updateSettings({ includeSaturdayInTimetable: next });
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    includeSaturday ? 'bg-[#4F46E5]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      includeSaturday ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-slate-200/80 bg-slate-50/70 px-6 py-3.5">
            <button
              type="submit"
              className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4338CA]"
            >
              Save Profile &amp; Preferences
            </button>
          </div>
        </section>
      </form>

      {/* Data Management & Demo Reset */}
      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-6 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Local Storage &amp; Demo Dataset
            </h2>
            <p className="text-xs text-slate-500">
              Your academic data persists automatically in browser storage. Export a JSON snapshot anytime or reset to sample data.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900">JSON Backup &amp; Restore</div>
              <div className="mt-0.5 text-xs text-slate-500">
                Download a complete copy of your subjects, logs, and timetable or restore from an existing file.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Backup</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import Backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 bg-red-50/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900">Reset to Demo Dataset</div>
              <div className="mt-0.5 text-xs text-slate-500">
                Restore the original sample subjects, history records, weekly timetable, and 75% threshold.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100/80 whitespace-nowrap self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      </section>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset to Demo Data"
        description="Your current changes will be replaced by the original NMIET sample dataset."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg bg-red-50/75 p-3.5 text-xs text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <p className="leading-relaxed">
              Restoring the official demo dataset will replace your profile, subjects, attendance history, weekly timetable, attendance threshold (75%), and planner preferences with the original sample data. Export a JSON backup first if you want to keep your current records.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Reset to Demo Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
