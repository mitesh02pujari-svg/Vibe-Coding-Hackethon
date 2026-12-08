import assert from 'node:assert/strict';
import {
  calculateAttendancePercentage,
  calculateMaxMissable,
  calculateRequiredConsecutive,
  computeOverallSummary,
  computeWeeklyTrends,
  evaluateSubjectAttendance,
  simulateFutureAttendance,
  validateAttendanceInputs,
} from './engine';
import { generateRecommendations } from './recommendations';
import { createSeedState } from '../storage/seedData';
import { academicRepository, validateAndMigrateState } from '../storage/repository';

let passed = 0;

function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Edge case: No lectures conducted (0/0)', () => {
  assert.equal(calculateAttendancePercentage(0, 0), null);
  assert.equal(calculateRequiredConsecutive(0, 0, 75), 0);
  assert.equal(calculateMaxMissable(0, 0, 75), 0);
  const metrics = evaluateSubjectAttendance(
    { name: 'Physics', attended: 0, conducted: 0, weeklyLectures: 3 },
    75
  );
  assert.equal(metrics.status, 'no_data');
  assert.equal(metrics.percentage, null);
});

test('Edge case: Zero attended lectures (0/5 at 75%) requires 15 consecutive', () => {
  assert.equal(calculateAttendancePercentage(0, 5), 0);
  assert.equal(calculateRequiredConsecutive(0, 5, 75), 15);
  assert.equal((0 + 15) / (5 + 15) >= 0.75, true);
  assert.equal((0 + 14) / (5 + 14) < 0.75, true);
  assert.equal(calculateMaxMissable(0, 5, 75), 0);
});

test('Edge case: Exactly at threshold (18/24 = 75%) has 0 required and 0 missable', () => {
  assert.equal(calculateAttendancePercentage(18, 24), 75);
  assert.equal(calculateRequiredConsecutive(18, 24, 75), 0);
  assert.equal(calculateMaxMissable(18, 24, 75), 0);
  const metrics = evaluateSubjectAttendance(
    { name: 'Data Science', attended: 18, conducted: 24, weeklyLectures: 3 },
    75
  );
  assert.equal(metrics.status, 'borderline');
});

test('Edge case: 100% threshold with missed class is mathematically impossible', () => {
  assert.equal(calculateRequiredConsecutive(9, 10, 100), null);
  assert.equal(calculateMaxMissable(9, 10, 100), 0);
  const metrics = evaluateSubjectAttendance(
    { name: 'Electronics', attended: 9, conducted: 10, weeklyLectures: 4 },
    100
  );
  assert.equal(metrics.isRecoveryImpossible, true);
  assert.equal(metrics.status, 'critical');
});

test('Edge case: 100% threshold with perfect attendance (10/10) allows 0 misses', () => {
  assert.equal(calculateRequiredConsecutive(10, 10, 100), 0);
  assert.equal(calculateMaxMissable(10, 10, 100), 0);
  const metrics = evaluateSubjectAttendance(
    { name: 'Math', attended: 10, conducted: 10, weeklyLectures: 4 },
    100
  );
  assert.equal(metrics.isRecoveryImpossible, false);
  assert.equal(metrics.status, 'borderline');
});

test('Below threshold recovery math: Signals (15/25 at 75%) needs 15; Electronics (22/31 at 75%) needs 5', () => {
  assert.equal(calculateRequiredConsecutive(15, 25, 75), 15);
  assert.equal(calculateRequiredConsecutive(22, 31, 75), 5);
  assert.equal((22 + 4) / (31 + 4) < 0.75, true);
  assert.equal((22 + 5) / (31 + 5) >= 0.75, true);
});

test('Above threshold safe absence math: Math (26/32 at 75%) = 2; DSA (29/33 at 75%) = 5', () => {
  assert.equal(calculateMaxMissable(26, 32, 75), 2);
  assert.equal(26 / (32 + 2) >= 0.75, true);
  assert.equal(26 / (32 + 3) < 0.75, true);

  assert.equal(calculateMaxMissable(29, 33, 75), 5);
  assert.equal(29 / (33 + 5) >= 0.75, true);
  assert.equal(29 / (33 + 6) < 0.75, true);
});

test('Validation rejects negative numbers, decimals, attended > conducted, and bad thresholds', () => {
  assert.equal(validateAttendanceInputs(-1, 10, 75).valid, false);
  assert.equal(validateAttendanceInputs(11, 10, 75).valid, false);
  assert.equal(validateAttendanceInputs(5.5, 10, 75).valid, false);
  assert.equal(validateAttendanceInputs(5, 10, 0).valid, false);
  assert.equal(validateAttendanceInputs(5, 10, 101).valid, false);
  assert.equal(validateAttendanceInputs(10, 10, 75).valid, true);
});

test('What-If simulation reflects added attended and missed lectures accurately', () => {
  const projected = simulateFutureAttendance(22, 31, 5, 0, 75);
  assert.equal(projected.attended, 27);
  assert.equal(projected.conducted, 36);
  assert.equal(projected.percentage, 75);
  assert.equal(projected.requiredConsecutive, 0);
});

test('Official NMIET seed dataset integrity, counters, recommendations, and weekly trends', () => {
  const seed = createSeedState();

  // Official NMIET profile settings
  assert.equal(seed.settings.studentName, 'Aarav Deshmukh');
  assert.equal(
    seed.settings.collegeName,
    'Nutan Maharashtra Institute of Engineering and Technology (NMIET)'
  );
  assert.equal(seed.settings.department, 'B.Tech Electronics & Computer Engineering');
  assert.equal(seed.settings.semester, 'Semester 4');
  assert.equal(seed.settings.currentAcademicWeek, 1);
  assert.equal(seed.settings.totalSemesterWeeks, 16);
  assert.equal(seed.settings.attendanceThreshold, 75);
  assert.equal(seed.settings.showRiskWarningsInPlanner, true);
  assert.equal(seed.settings.includeSaturdayInTimetable, false);

  // Official five-subject attendance counters and history synchronization
  const expectedByCode: Record<string, { conducted: number; attended: number }> = {
    MA204: { conducted: 34, attended: 27 },
    EC201: { conducted: 33, attended: 24 },
    EC205: { conducted: 25, attended: 15 },
    CS202: { conducted: 33, attended: 29 },
    DS208: { conducted: 24, attended: 18 },
  };

  assert.equal(seed.subjects.length, 5);
  for (const subject of seed.subjects) {
    const expected = expectedByCode[subject.code];
    assert.ok(expected, `Unexpected subject code ${subject.code}`);
    assert.equal(subject.conducted, expected.conducted);
    assert.equal(subject.attended, expected.attended);
    assert.equal(subject.history.length, expected.conducted);
    assert.equal(
      subject.history.filter((r) => r.status === 'attended').length,
      expected.attended
    );
  }

  const summary = computeOverallSummary(seed.subjects, 75);
  assert.equal(summary.subjectsCount, 5);
  assert.equal(summary.totalConducted, 149);
  assert.equal(summary.totalAttended, 113);
  assert.equal(summary.subjectsBelowThreshold, 2);
  assert.equal(summary.subjectsCritical, 1);

  // Verify EC201 (24/33 = 72.73%) requires 3 consecutive lectures to reach 75% (27/36)
  assert.equal(calculateRequiredConsecutive(24, 33, 75), 3);
  // Verify MA204 (27/34 = 79.41%) can safely miss 2 lectures (27/36 = 75%)
  assert.equal(calculateMaxMissable(27, 34, 75), 2);

  const recs = generateRecommendations(seed.subjects, 75);
  assert.equal(recs.length, 5);
  // Highest priority recommendation must be Signals and Systems (60% critical)
  assert.equal(recs[0].subjectCode, 'EC205');
  assert.equal(recs[0].severity, 'critical');
  // Second must be Analog & Digital Electronics (72.7% at risk)
  assert.equal(recs[1].subjectCode, 'EC201');
  assert.equal(recs[1].severity, 'at_risk');

  const trends = computeWeeklyTrends(seed.subjects);
  assert.ok(trends.length >= 8, 'Expected at least 8 weekly trend buckets');
});

test('Repository validation sanitizes malformed state and rejects invalid payloads', () => {
  assert.equal(validateAndMigrateState(null), null);
  assert.equal(validateAndMigrateState({ foo: 'bar' }), null);

  const sanitized = validateAndMigrateState({
    settings: { attendanceThreshold: 250 },
    subjects: [
      {
        id: 's1',
        name: 'Test Subject',
        code: 'ts101',
        faculty: 'Prof X',
        weeklyLectures: 4,
        conducted: 10,
        attended: 25, // invalid > conducted, should clamp to 10
        history: [],
      },
    ],
    schedule: [],
  });

  assert.ok(sanitized);
  assert.equal(sanitized.settings.attendanceThreshold, 100);
  assert.equal(sanitized.subjects[0].attended, 10);
  assert.equal(sanitized.subjects[0].conducted, 10);
});

test('First-time load, user persistence across reloads, and atomic reset without duplicates', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };

  const originalWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = { localStorage: mockStorage };

  try {
    // 1. Fresh launch loads official NMIET demo dataset
    const firstLoad = academicRepository.load();
    assert.equal(
      firstLoad.settings.collegeName,
      'Nutan Maharashtra Institute of Engineering and Technology (NMIET)'
    );
    assert.equal(firstLoad.subjects.length, 5);
    assert.equal(firstLoad.subjects[0].conducted, 34);

    // 2. Simulate user mutation and save (changing attendance + custom name)
    const mutated = {
      ...firstLoad,
      settings: { ...firstLoad.settings, studentName: 'Custom Student', attendanceThreshold: 80 },
      subjects: firstLoad.subjects.map((s) =>
        s.code === 'MA204' ? { ...s, conducted: s.conducted + 1, attended: s.attended + 1 } : s
      ),
    };
    assert.equal(academicRepository.save(mutated), true);

    // 3. Reloading preserves user changes instead of overwriting
    const afterReload = academicRepository.load();
    assert.equal(afterReload.settings.studentName, 'Custom Student');
    assert.equal(afterReload.settings.attendanceThreshold, 80);
    assert.equal(afterReload.subjects.find((s) => s.code === 'MA204')?.conducted, 35);

    // 4. Atomic Reset to Demo Data restores exact official values with zero duplicates
    const resetResult = academicRepository.reset();
    assert.equal(resetResult.ok, true);
    if (resetResult.ok) {
      assert.equal(resetResult.state.settings.studentName, 'Aarav Deshmukh');
      assert.equal(resetResult.state.settings.attendanceThreshold, 75);
      assert.equal(resetResult.state.settings.currentAcademicWeek, 1);
      assert.equal(resetResult.state.settings.includeSaturdayInTimetable, false);
      assert.equal(resetResult.state.subjects.length, 5);
      const uniqueIds = new Set(resetResult.state.subjects.map((s) => s.id));
      assert.equal(uniqueIds.size, 5);
      assert.equal(resetResult.state.subjects.find((s) => s.code === 'MA204')?.conducted, 34);
      assert.equal(resetResult.state.subjects.find((s) => s.code === 'MA204')?.attended, 27);
    }

    // 5. Subsequent reload sees the restored demo state cleanly
    const afterResetReload = academicRepository.load();
    assert.equal(afterResetReload.settings.studentName, 'Aarav Deshmukh');
    assert.equal(afterResetReload.subjects.length, 5);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = originalWindow;
    }
  }
});

console.log(`\nAll ${passed} CampusPulse attendance engine tests passed.`);
