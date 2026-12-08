import type { RiskLevel } from '../../types/academic';

export function getStatusColorClass(status: RiskLevel): string {
  switch (status) {
    case 'critical':
      return 'text-[#B91C1C]';
    case 'at_risk':
      return 'text-[#B45309]';
    case 'borderline':
      return 'text-[#B45309]';
    case 'safe':
      return 'text-[#0F766E]';
    case 'no_data':
      return 'text-[#64748B]';
  }
}

export function getProgressBarColor(status: RiskLevel): string {
  switch (status) {
    case 'critical':
      return '#B91C1C';
    case 'at_risk':
      return '#D97706';
    case 'borderline':
      return '#D97706';
    case 'safe':
      return '#0F766E';
    case 'no_data':
      return '#CBD5E1';
  }
}

export function StatusText({
  status,
  label,
}: {
  status: RiskLevel;
  label: string;
}) {
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${getStatusColorClass(status)}`}>
      {label}
    </span>
  );
}
