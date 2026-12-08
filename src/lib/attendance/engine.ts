import type {
  AttendanceMetrics,
  OverallSummary,
  RiskLevel,
  Subject,
  WeeklyTrendPoint,
} from '../../types/academic';

const EPSILON = 1e-9;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates raw attendance numbers and threshold bounds.
 */
export function validateAttendanceInputs(
  attended: number,
  total: number,
  threshold: number
): ValidationResult {
  if (!Number.isFinite(attended) || !Number.isFinite(total) || !Number.isFinite(threshold)) {
    return { valid: false, error: 'Attendance values and threshold must be valid numbers.' };
  }
  if (!Number.isInteger(attended) || !Number.isInteger(total)) {
    return { valid: false, error: 'Attended and conducted lecture counts must be whole numbers.' };
  }
  if (attended < 0 || total < 0) {
    return { valid: false, error: 'Lecture counts cannot be negative.' };
  }
  if (attended > total) {
    return { valid: false, error: 'Attended lectures cannot exceed total conducted lectures.' };
  }
  if (threshold <= 0 || threshold > 100) {
    return { valid: false, error: 'Attendance threshold must be between 1% and 100%.' };
  }
  return { valid: true };
}

/**
 * Normalizes potentially out-of-range inputs safely for display calculations.
 */
export function sanitizeAttendancePair(attended: number, total: number): {
  attended: number;
  total: number;
} {
  const safeTotal = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  const safeAttended = Number.isFinite(attended)
    ? Math.max(0, Math.min(safeTotal, Math.floor(attended)))
    : 0;
  return { attended: safeAttended, total: safeTotal };
}

export function sanitizeThreshold(threshold: number): number {
  if (!Number.isFinite(threshold)) return 75;
  return Math.max(1, Math.min(100, Math.round(threshold * 10) / 10));
}

/**
 * Current attendance percentage: (attended / total) * 100.
 * Returns null when no lectures have been conducted yet.
 */
export function calculateAttendancePercentage(attended: number, total: number): number | null {
  const pair = sanitizeAttendancePair(attended, total);
  if (pair.total === 0) return null;
  return (pair.attended / pair.total) * 100;
}

/**
 * Finds the smallest non-negative integer x satisfying:
 * (attended + x) / (total + x) >= threshold / 100.
 *
 * Returns null when mathematically impossible (threshold === 100 and attended < total).
 */
export function calculateRequiredConsecutive(
  attended: number,
  total: number,
  threshold: number
): number | null {
  const pair = sanitizeAttendancePair(attended, total);
  const safeThreshold = sanitizeThreshold(threshold);
  const targetRatio = safeThreshold / 100;

  if (pair.total === 0) {
    return 0;
  }

  const currentPct = (pair.attended / pair.total) * 100;
  if (currentPct >= safeThreshold - EPSILON) {
    return 0;
  }

  if (safeThreshold >= 100) {
    // Since currentPct < 100, at least one class was missed; 100% can never be reached again.
    return null;
  }

  // Analytical lower bound: x >= (T * n - a) / (1 - T)
  const rawEstimate = (targetRatio * pair.total - pair.attended) / (1 - targetRatio);
  let x = Math.max(0, Math.ceil(rawEstimate - EPSILON));

  // Verify exact integer minimality against floating-point edge cases
  while (
    x > 0 &&
    ((pair.attended + (x - 1)) / (pair.total + (x - 1))) * 100 >= safeThreshold - EPSILON
  ) {
    x -= 1;
  }
  while (((pair.attended + x) / (pair.total + x)) * 100 < safeThreshold - EPSILON) {
    x += 1;
  }

  return x;
}

/**
 * Finds the largest non-negative integer x satisfying:
 * attended / (total + x) >= threshold / 100.
 */
export function calculateMaxMissable(
  attended: number,
  total: number,
  threshold: number
): number {
  const pair = sanitizeAttendancePair(attended, total);
  const safeThreshold = sanitizeThreshold(threshold);

  if (pair.total === 0 || pair.attended === 0) {
    return 0;
  }

  const currentPct = (pair.attended / pair.total) * 100;
  if (currentPct < safeThreshold - EPSILON) {
    return 0;
  }

  if (safeThreshold >= 100) {
    return 0;
  }

  // Analytical upper bound: x <= (a / T) - n
  const rawEstimate = (pair.attended * 100) / safeThreshold - pair.total;
  let x = Math.max(0, Math.floor(rawEstimate + EPSILON));

  // Verify exact integer maximality against floating-point boundaries
  while (x > 0 && (pair.attended / (pair.total + x)) * 100 < safeThreshold - EPSILON) {
    x -= 1;
  }
  while ((pair.attended / (pair.total + x + 1)) * 100 >= safeThreshold - EPSILON) {
    x += 1;
  }

  return x;
}

export function determineRiskLevel(
  percentage: number | null,
  threshold: number,
  maxMissable: number,
  isRecoveryImpossible: boolean
): RiskLevel {
  if (percentage === null) return 'no_data';
  if (isRecoveryImpossible) return 'critical';

  const gap = percentage - threshold;
  if (gap < -10 - EPSILON) return 'critical';
  if (gap < -EPSILON) return 'at_risk';
  if (maxMissable === 0) return 'borderline';
  return 'safe';
}

export function getRiskLabel(status: RiskLevel): string {
  switch (status) {
    case 'critical':
      return 'Critical';
    case 'at_risk':
      return 'At Risk';
    case 'borderline':
      return 'On Threshold';
    case 'safe':
      return 'Safe';
    case 'no_data':
      return 'No Classes';
  }
}

export function formatPercentage(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}

/**
 * Produces complete mathematical metrics and plain-English explanations for a subject.
 */
export function evaluateSubjectAttendance(
  subject: Pick<Subject, 'name' | 'attended' | 'conducted' | 'weeklyLectures'>,
  threshold: number
): AttendanceMetrics {
  const pair = sanitizeAttendancePair(subject.attended, subject.conducted);
  const safeThreshold = sanitizeThreshold(threshold);
  const missed = pair.total - pair.attended;
  const percentage = calculateAttendancePercentage(pair.attended, pair.total);
  const requiredConsecutive = calculateRequiredConsecutive(
    pair.attended,
    pair.total,
    safeThreshold
  );
  const isRecoveryImpossible = percentage !== null && requiredConsecutive === null;
  const maxMissable = calculateMaxMissable(pair.attended, pair.total, safeThreshold);
  const status = determineRiskLevel(
    percentage,
    safeThreshold,
    maxMissable,
    isRecoveryImpossible
  );
  const deficitFromThreshold = percentage === null ? 0 : percentage - safeThreshold;

  const weeklyRate = Math.max(1, Math.floor(subject.weeklyLectures || 1));
  const weeksToRecover =
    requiredConsecutive !== null && requiredConsecutive > 0
      ? Math.ceil(requiredConsecutive / weeklyRate)
      : null;

  let shortAction = '';
  let explanation = '';

  if (percentage === null) {
    shortAction = 'Log first lecture';
    explanation = `No lectures have been conducted yet for ${subject.name}. Record your first attended or missed class to begin tracking against the ${safeThreshold}% requirement.`;
  } else if (isRecoveryImpossible) {
    shortAction = '100% unreachable';
    explanation = `Current attendance is ${percentage.toFixed(1)}% (${pair.attended}/${pair.total}). Because ${missed} ${missed === 1 ? 'lecture has' : 'lectures have'} already been missed, a 100% threshold cannot be met mathematically without faculty condonation or a lower threshold.`;
  } else if (requiredConsecutive !== null && requiredConsecutive > 0) {
    const projectedPct =
      ((pair.attended + requiredConsecutive) / (pair.total + requiredConsecutive)) * 100;
    const lectureWord = requiredConsecutive === 1 ? 'lecture' : 'lectures';
    shortAction = `Attend next ${requiredConsecutive}`;
    const weekNote =
      weeksToRecover && weeksToRecover > 0
        ? ` At ${weeklyRate} ${weeklyRate === 1 ? 'class' : 'classes'}/week, recovery takes roughly ${weeksToRecover} ${weeksToRecover === 1 ? 'week' : 'weeks'}.`
        : '';
    explanation = `Currently ${Math.abs(deficitFromThreshold).toFixed(1)}% below the ${safeThreshold}% requirement (${pair.attended}/${pair.total}). Attend the next ${requiredConsecutive} consecutive ${lectureWord} without missing any to reach ${projectedPct.toFixed(1)}%.${weekNote}`;
  } else if (maxMissable === 0) {
    const ifMissOne = (pair.attended / (pair.total + 1)) * 100;
    shortAction = 'Cannot miss next';
    explanation =
      Math.abs(deficitFromThreshold) < 0.05
        ? `Attendance is exactly on the ${safeThreshold}% threshold (${pair.attended}/${pair.total}). Missing the next lecture will drop it to ${ifMissOne.toFixed(1)}%, placing this subject below requirement.`
        : `Attendance meets the ${safeThreshold}% target at ${percentage.toFixed(1)}% (${pair.attended}/${pair.total}), but carries zero absence margin—missing the next lecture drops it to ${ifMissOne.toFixed(1)}%.`;
  } else {
    const afterMissingMax = (pair.attended / (pair.total + maxMissable)) * 100;
    const lectureWord = maxMissable === 1 ? 'lecture' : 'lectures';
    shortAction = `Can miss ${maxMissable}`;
    explanation = `Attendance stands at ${percentage.toFixed(1)}% (${pair.attended}/${pair.total}), ${deficitFromThreshold.toFixed(1)}% above the ${safeThreshold}% target. You can miss up to ${maxMissable} consecutive ${lectureWord} and still stay at ${afterMissingMax.toFixed(1)}%.`;
  }

  return {
    attended: pair.attended,
    conducted: pair.total,
    missed,
    percentage,
    threshold: safeThreshold,
    status,
    statusLabel: getRiskLabel(status),
    deficitFromThreshold,
    requiredConsecutive,
    isRecoveryImpossible,
    maxMissable,
    weeksToRecover,
    shortAction,
    explanation,
  };
}

/**
 * Interactive "What-If" projection calculator for a subject.
 */
export function simulateFutureAttendance(
  attended: number,
  conducted: number,
  addAttended: number,
  addMissed: number,
  threshold: number
): AttendanceMetrics {
  const safeAddAttended = Math.max(0, Math.floor(addAttended || 0));
  const safeAddMissed = Math.max(0, Math.floor(addMissed || 0));
  const nextAttended = Math.max(0, Math.floor(attended)) + safeAddAttended;
  const nextConducted = Math.max(0, Math.floor(conducted)) + safeAddAttended + safeAddMissed;

  return evaluateSubjectAttendance(
    {
      name: 'Projected attendance',
      attended: nextAttended,
      conducted: nextConducted,
      weeklyLectures: 1,
    },
    threshold
  );
}

/**
 * Aggregates overall attendance metrics across all enrolled subjects.
 */
export function computeOverallSummary(
  subjects: Subject[],
  threshold: number
): OverallSummary {
  const safeThreshold = sanitizeThreshold(threshold);
  let totalConducted = 0;
  let totalAttended = 0;
  let subjectsBelowThreshold = 0;
  let subjectsCritical = 0;
  let subjectsBorderline = 0;
  let subjectsSafe = 0;
  let subjectsNoData = 0;

  for (const subject of subjects) {
    const metrics = evaluateSubjectAttendance(subject, safeThreshold);
    totalConducted += metrics.conducted;
    totalAttended += metrics.attended;

    if (metrics.status === 'critical') {
      subjectsCritical += 1;
      subjectsBelowThreshold += 1;
    } else if (metrics.status === 'at_risk') {
      subjectsBelowThreshold += 1;
    } else if (metrics.status === 'borderline') {
      subjectsBorderline += 1;
    } else if (metrics.status === 'safe') {
      subjectsSafe += 1;
    } else {
      subjectsNoData += 1;
    }
  }

  const overallPercentage = calculateAttendancePercentage(totalAttended, totalConducted);
  const requiredOverallConsecutive = calculateRequiredConsecutive(
    totalAttended,
    totalConducted,
    safeThreshold
  );
  const maxOverallMissable = calculateMaxMissable(
    totalAttended,
    totalConducted,
    safeThreshold
  );

  return {
    totalConducted,
    totalAttended,
    totalMissed: totalConducted - totalAttended,
    overallPercentage,
    subjectsCount: subjects.length,
    subjectsBelowThreshold,
    subjectsCritical,
    subjectsBorderline,
    subjectsSafe,
    subjectsNoData,
    requiredOverallConsecutive,
    maxOverallMissable,
  };
}

/**
 * Computes chronological weekly attendance trends strictly from actual subject attendance logs.
 * Groups records by ISO Monday-start week and computes both weekly and cumulative percentages.
 */
export function computeWeeklyTrends(subjects: Subject[]): WeeklyTrendPoint[] {
  const allRecords: Array<{ date: string; status: 'attended' | 'missed' }> = [];

  for (const subject of subjects) {
    for (const entry of subject.history) {
      if (entry.date && (entry.status === 'attended' || entry.status === 'missed')) {
        allRecords.push({ date: entry.date, status: entry.status });
      }
    }
  }

  if (allRecords.length === 0) return [];

  // Map each date to the Monday of its week (YYYY-MM-DD)
  const buckets = new Map<string, { attended: number; conducted: number }>();

  for (const rec of allRecords) {
    const parsed = new Date(`${rec.date}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) continue;
    const day = parsed.getDay(); // 0=Sun, 1=Mon...
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(parsed);
    monday.setDate(parsed.getDate() + diffToMonday);
    const key = monday.toISOString().slice(0, 10);

    const existing = buckets.get(key) ?? { attended: 0, conducted: 0 };
    existing.conducted += 1;
    if (rec.status === 'attended') existing.attended += 1;
    buckets.set(key, existing);
  }

  const sortedKeys = Array.from(buckets.keys()).sort();
  let runningAttended = 0;
  let runningConducted = 0;

  return sortedKeys.map((weekStart, idx) => {
    const bucket = buckets.get(weekStart)!;
    runningAttended += bucket.attended;
    runningConducted += bucket.conducted;

    const weeklyPct = bucket.conducted > 0 ? (bucket.attended / bucket.conducted) * 100 : 0;
    const cumulativePct =
      runningConducted > 0 ? (runningAttended / runningConducted) * 100 : 0;

    return {
      weekLabel: `Wk ${idx + 1}`,
      weekIndex: idx + 1,
      conducted: bucket.conducted,
      attended: bucket.attended,
      missed: bucket.conducted - bucket.attended,
      weeklyPercentage: Math.round(weeklyPct * 10) / 10,
      cumulativePercentage: Math.round(cumulativePct * 10) / 10,
    };
  });
}
