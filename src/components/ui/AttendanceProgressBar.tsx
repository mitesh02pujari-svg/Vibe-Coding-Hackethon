import type { RiskLevel } from '../../types/academic';
import { getProgressBarColor } from './StatusText';

interface AttendanceProgressBarProps {
  percentage: number | null;
  threshold: number;
  status: RiskLevel;
  heightClass?: string;
  className?: string;
  showThresholdTick?: boolean;
}

export function AttendanceProgressBar({
  percentage,
  threshold,
  status,
  heightClass = 'h-2',
  className = 'w-full',
  showThresholdTick = true,
}: AttendanceProgressBarProps) {
  const pctWidth = Math.min(100, Math.max(0, percentage ?? 0));
  const clampedThreshold = Math.min(100, Math.max(0, threshold));

  return (
    <div
      className={`relative ${heightClass} ${className} rounded-full bg-slate-100`}
      role="progressbar"
      aria-valuenow={percentage !== null ? Math.round(percentage) : 0}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{
          width: `${pctWidth}%`,
          backgroundColor: getProgressBarColor(status),
        }}
      />
      {showThresholdTick && clampedThreshold > 0 && clampedThreshold < 100 ? (
        <span
          aria-hidden="true"
          title={`${threshold}% target threshold`}
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-3.5 w-[2px] -translate-x-1/2 rounded-full bg-slate-700/75"
          style={{ left: `${clampedThreshold}%` }}
        />
      ) : null}
    </div>
  );
}
