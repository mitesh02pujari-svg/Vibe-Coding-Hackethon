interface AttendanceRingProps {
  percentage: number | null;
  threshold: number;
  size?: number;
  strokeWidth?: number;
}

export function AttendanceRing({
  percentage,
  threshold,
  size = 112,
  strokeWidth = 9,
}: AttendanceRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = percentage === null ? 0 : Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const isBelow = percentage !== null && percentage < threshold;
  const isCritical = percentage !== null && percentage < Math.max(0, threshold - 10);

  const strokeColor =
    percentage === null
      ? '#CBD5E1'
      : isCritical
        ? '#DC2626'
        : isBelow
          ? '#D97706'
          : '#4F46E5';

  // Angle for threshold tick mark around the ring (starting from -90deg top)
  const thresholdAngle = (Math.min(100, Math.max(0, threshold)) / 100) * 360 - 90;
  const thresholdRad = (thresholdAngle * Math.PI) / 180;
  const center = size / 2;
  const innerR = radius - strokeWidth / 2 - 2;
  const outerR = radius + strokeWidth / 2 + 2;
  const x1 = center + innerR * Math.cos(thresholdRad);
  const y1 = center + innerR * Math.sin(thresholdRad);
  const x2 = center + outerR * Math.cos(thresholdRad);
  const y2 = center + outerR * Math.sin(thresholdRad);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${center} ${center})`}
          className="transition-all duration-300"
        />
        {threshold > 0 && threshold < 100 ? (
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#334155"
            strokeWidth={2}
            strokeLinecap="round"
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-semibold tabular-nums text-slate-900 leading-none">
          {percentage === null ? '—' : `${percentage.toFixed(1)}%`}
        </span>
        <span className="mt-1 text-[11px] font-medium text-slate-500 tabular-nums">
          Goal {threshold}%
        </span>
      </div>
    </div>
  );
}
