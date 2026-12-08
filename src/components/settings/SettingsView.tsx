import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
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
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">Settings</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Configure your student profile, institutional attendance policy, planner preferences, and local data backups.
        </p>
      </div>

      {formError ? (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Student Profile Section */}
        <section className="rounded-lg border border-[#E5E4DF] bg-white">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E4DF] px-6 py-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Student Profile</h2>
              <p className="text-xs text-[#64748B]">
                Displayed across your dashboard greeting and academic overview
              </p>
            </div>
            <span className="text-xs font-medium tracking-wide text-[#64748B]">
              DEMO ACCOUNT · Sample Data
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-sm font-medium text-[#0F172A]">
                Student Full Name
              </label>
              <input
                id="set-name"
                type="text"
                required
                maxLength={80}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-college" className="block text-sm font-medium text-[#0F172A]">
                College / University Name
              </label>
              <input
                id="set-college"
                type="text"
                required
                maxLength={120}
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-dept" className="block text-sm font-medium text-[#0F172A]">
                Program &amp; Department
              </label>
              <input
                id="set-dept"
                type="text"
                maxLength={120}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-semester" className="block text-sm font-medium text-[#0F172A]">
                Current Term / Semester
              </label>
              <input
                id="set-semester"
                type="text"
                maxLength={40}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-week" className="block text-sm font-medium text-[#0F172A]">
                Current Academic Week
              </label>
              <input
                id="set-week"
                type="number"
                min={1}
                max={30}
                value={currentAcademicWeek}
                onChange={(e) => setCurrentAcademicWeek(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-total-weeks" className="block text-sm font-medium text-[#0F172A]">
                Total Semester Weeks
              </label>
              <input
                id="set-total-weeks"
                type="number"
                min={4}
                max={30}
                value={totalSemesterWeeks}
                onChange={(e) => setTotalSemesterWeeks(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E5E4DF] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Attendance Threshold & Academic Preferences */}
        <section className="rounded-lg border border-[#E5E4DF] bg-white">
          <div className="border-b border-[#E5E4DF] px-6 py-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Attendance Policy &amp; Preferences
            </h2>
            <p className="text-xs text-[#64748B]">
              Adjusting the minimum threshold immediately recalculates recovery plans and risk flags across all views
            </p>
          </div>
          <div className="space-y-6 p-6">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="set-threshold" className="text-sm font-medium text-[#0F172A]">
                  Required Attendance Threshold
                </label>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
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
                className="mt-3 w-full accent-[#0F172A]"
              />
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {THRESHOLD_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleThresholdInstantUpdate(preset)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                      threshold === preset
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-[#E5E4DF] bg-white text-[#475569] hover:bg-[#F3F2EE]'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
              {threshold === 100 ? (
                <p className="mt-2 text-xs text-[#B45309]">
                  At a 100% threshold, any subject with even one recorded absence cannot mathematically recover to 100% and will be flagged accordingly.
                </p>
              ) : null}
            </div>

            <div className="space-y-3 border-t border-[#E5E4DF] pt-5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRiskWarnings}
                  onChange={(e) => {
                    setShowRiskWarnings(e.target.checked);
                    updateSettings({ showRiskWarningsInPlanner: e.target.checked });
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0F766E]"
                />
                <div>
                  <div className="text-sm font-medium text-[#0F172A]">
                    Highlight attendance risk in Weekly Planner
                  </div>
                  <div className="text-xs text-[#64748B]">
                    Annotate timetable sessions for subjects below threshold or with zero absence cushion.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSaturday}
                  onChange={(e) => {
                    setIncludeSaturday(e.target.checked);
                    updateSettings({ includeSaturdayInTimetable: e.target.checked });
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0F766E]"
                />
                <div>
                  <div className="text-sm font-medium text-[#0F172A]">
                    Include Saturday in weekly timetable
                  </div>
                  <div className="text-xs text-[#64748B]">
                    Show Saturday sessions alongside Monday through Friday in the planner grid.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-[#E5E4DF] bg-[#F8F7F4]/50 px-6 py-3.5">
            <button
              type="submit"
              className="rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
            >
              Save Profile &amp; Preferences
            </button>
          </div>
        </section>
      </form>

      {/* Data Management & Demo Reset */}
      <section className="rounded-lg border border-[#E5E4DF] bg-white">
        <div className="border-b border-[#E5E4DF] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Local Storage &amp; Demo Dataset
          </h2>
          <p className="text-xs text-[#64748B]">
            Your academic data persists automatically in versioned browser storage. Export a JSON snapshot anytime or reset to sample engineering data.
          </p>
        </div>

        <div className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F3F2EE]"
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

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] self-start sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Demo Data</span>
          </button>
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
          <p className="text-sm text-[#475569]">
            Restoring the official demo dataset will replace your profile, subjects, attendance history, weekly timetable, attendance threshold (75%), and planner preferences with the original sample data. This cannot be undone unless you export a backup first.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-md border border-[#E5E4DF] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8F7F4]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="rounded-md bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white hover:bg-[#991B1B]"
            >
              Reset to Demo Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
