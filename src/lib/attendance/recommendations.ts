import type { Recommendation, Subject } from '../../types/academic';
import { evaluateSubjectAttendance, sanitizeThreshold } from './engine';

/**
 * Deterministic rules-based Recommendation Engine.
 * Calculates actionable academic recommendations strictly from live subject records
 * and prioritizes subjects by academic risk severity.
 */
export function generateRecommendations(
  subjects: Subject[],
  threshold: number
): Recommendation[] {
  const safeThreshold = sanitizeThreshold(threshold);
  const recommendations: Recommendation[] = [];

  for (const subject of subjects) {
    const metrics = evaluateSubjectAttendance(subject, safeThreshold);

    if (metrics.status === 'no_data') {
      recommendations.push({
        id: `rec-${subject.id}`,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        priority: 10,
        severity: 'no_data',
        category: 'Getting Started',
        title: `No lectures logged for ${subject.name}`,
        detail: `Start recording attendance for ${subject.code} (${subject.weeklyLectures} classes/week) to track eligibility against the ${safeThreshold}% requirement.`,
        actionHint: 'Record first class',
        metrics,
      });
      continue;
    }

    if (metrics.isRecoveryImpossible) {
      recommendations.push({
        id: `rec-${subject.id}`,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        priority: 1000,
        severity: 'critical',
        category: 'Critical Recovery',
        title: `${subject.name} cannot reach 100% threshold`,
        detail: `At ${metrics.percentage!.toFixed(1)}% (${metrics.attended}/${metrics.conducted}), ${metrics.missed} missed ${metrics.missed === 1 ? 'class prevents' : 'classes prevent'} hitting 100%. Contact ${subject.faculty} about medical/official condonation or verify your target threshold.`,
        actionHint: 'Review threshold or consult faculty',
        metrics,
      });
      continue;
    }

    if (metrics.status === 'critical') {
      const req = metrics.requiredConsecutive ?? 0;
      const deficit = Math.abs(metrics.deficitFromThreshold);
      const priority = 500 + Math.round(deficit * 10) + req * 2;
      const weekStr =
        metrics.weeksToRecover && metrics.weeksToRecover > 0
          ? ` (~${metrics.weeksToRecover} ${metrics.weeksToRecover === 1 ? 'week' : 'weeks'} of perfect attendance)`
          : '';

      recommendations.push({
        id: `rec-${subject.id}`,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        priority,
        severity: 'critical',
        category: 'Critical Recovery',
        title: `Critical deficit in ${subject.name} (${metrics.percentage!.toFixed(1)}%)`,
        detail: `${subject.code} is ${deficit.toFixed(1)}% below the ${safeThreshold}% bar. You must attend the next ${req} consecutive ${req === 1 ? 'lecture' : 'lectures'}${weekStr} without skipping to restore eligibility.`,
        actionHint: `Attend next ${req} straight`,
        metrics,
      });
      continue;
    }

    if (metrics.status === 'at_risk') {
      const req = metrics.requiredConsecutive ?? 0;
      const deficit = Math.abs(metrics.deficitFromThreshold);
      const priority = 300 + Math.round(deficit * 10) + req * 2;
      const projected =
        ((metrics.attended + req) / (metrics.conducted + req)) * 100;

      recommendations.push({
        id: `rec-${subject.id}`,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        priority,
        severity: 'at_risk',
        category: 'Recovery Plan',
        title: `Recover ${subject.name} with ${req} consecutive ${req === 1 ? 'class' : 'classes'}`,
        detail: `Currently at ${metrics.percentage!.toFixed(1)}% (${metrics.attended}/${metrics.conducted}). Attending the next ${req} ${req === 1 ? 'session' : 'sessions'} in a row lifts ${subject.code} to ${projected.toFixed(1)}%, clearing the ${safeThreshold}% target.`,
        actionHint: `Attend next ${req}`,
        metrics,
      });
      continue;
    }

    if (metrics.status === 'borderline') {
      const dropPct = (metrics.attended / (metrics.conducted + 1)) * 100;
      const priority = 200 + Math.round(Math.max(0, 5 - metrics.deficitFromThreshold) * 10);

      recommendations.push({
        id: `rec-${subject.id}`,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        priority,
        severity: 'borderline',
        category: 'Zero Margin',
        title: `Zero absence cushion in ${subject.name}`,
        detail: `${subject.code} meets the ${safeThreshold}% requirement at ${metrics.percentage!.toFixed(1)}% (${metrics.attended}/${metrics.conducted}), but missing even 1 upcoming lecture will pull it down to ${dropPct.toFixed(1)}%.`,
        actionHint: 'Do not miss next lecture',
        metrics,
      });
      continue;
    }

    // Safe with >= 1 missable lecture
    const margin = metrics.maxMissable;
    const afterMiss = (metrics.attended / (metrics.conducted + margin)) * 100;
    const priority = 50 + Math.max(0, 20 - margin);

    recommendations.push({
      id: `rec-${subject.id}`,
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      priority,
      severity: 'safe',
      category: 'Safe Cushion',
      title: `${subject.name} is safely above target (${metrics.percentage!.toFixed(1)}%)`,
      detail: `${subject.code} has a healthy +${metrics.deficitFromThreshold.toFixed(1)}% buffer. You have a safe absence allowance of up to ${margin} consecutive ${margin === 1 ? 'lecture' : 'lectures'} (keeping you at ${afterMiss.toFixed(1)}%).`,
      actionHint: `Safe allowance: ${margin} ${margin === 1 ? 'class' : 'classes'}`,
      metrics,
    });
  }

  return recommendations.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.subjectName.localeCompare(b.subjectName);
  });
}
