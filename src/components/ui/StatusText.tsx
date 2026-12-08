import { AlertCircle, AlertTriangle, CheckCircle2, MinusCircle } from 'lucide-react';
import type { RiskLevel } from '../../types/academic';

export function getStatusColorClass(status: RiskLevel): string {
  switch (status) {
    case 'critical':
      return 'text-[#DC2626]';
    case 'at_risk':
      return 'text-[#D97706]';
    case 'borderline':
      return 'text-[#B45309]';
    case 'safe':
      return 'text-[#059669]';
    case 'no_data':
      return 'text-[#64748B]';
  }
}

export function getProgressBarColor(status: RiskLevel): string {
  switch (status) {
    case 'critical':
      return '#DC2626';
    case 'at_risk':
      return '#F59E0B';
    case 'borderline':
      return '#D97706';
    case 'safe':
      return '#4F46E5';
    case 'no_data':
      return '#CBD5E1';
  }
}

export function getSemanticChartColor(status: RiskLevel): string {
  switch (status) {
    case 'critical':
      return '#DC2626';
    case 'at_risk':
      return '#F59E0B';
    case 'borderline':
      return '#D97706';
    case 'safe':
      return '#10B981';
    case 'no_data':
      return '#CBD5E1';
  }
}

export function StatusText({
  status,
  label,
  showIcon = true,
}: {
  status: RiskLevel;
  label: string;
  showIcon?: boolean;
}) {
  const Icon =
    status === 'critical'
      ? AlertCircle
      : status === 'at_risk' || status === 'borderline'
        ? AlertTriangle
        : status === 'safe'
          ? CheckCircle2
          : MinusCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${getStatusColorClass(status)}`}
    >
      {showIcon ? <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
      <span>{label}</span>
    </span>
  );
}
