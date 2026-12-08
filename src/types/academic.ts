export type AttendanceEntryStatus = 'attended' | 'missed';

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  status: AttendanceEntryStatus;
  topic?: string;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  faculty: string;
  weeklyLectures: number;
  conducted: number;
  attended: number;
  history: AttendanceRecord[];
  createdAt: string;
  updatedAt: string;
}

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

export type SessionType = 'Lecture' | 'Lab' | 'Tutorial';

export interface ScheduleSlot {
  id: string;
  subjectId: string;
  day: DayOfWeek;
  startTime: string; // HH:MM (24-hour)
  endTime: string;   // HH:MM (24-hour)
  room: string;
  type: SessionType;
}

export interface StudentSettings {
  studentName: string;
  collegeName: string;
  department: string;
  semester: string;
  currentAcademicWeek: number;
  totalSemesterWeeks: number;
  attendanceThreshold: number; // 1 to 100
  showRiskWarningsInPlanner: boolean;
  includeSaturdayInTimetable: boolean;
}

export type RiskLevel = 'critical' | 'at_risk' | 'borderline' | 'safe' | 'no_data';

export interface AttendanceMetrics {
  attended: number;
  conducted: number;
  missed: number;
  percentage: number | null;
  threshold: number;
  status: RiskLevel;
  statusLabel: string;
  deficitFromThreshold: number; // negative when below threshold, positive when above
  requiredConsecutive: number | null; // null if impossible (e.g. 100% threshold with missed classes)
  isRecoveryImpossible: boolean;
  maxMissable: number;
  weeksToRecover: number | null;
  shortAction: string;
  explanation: string;
}

export interface Recommendation {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  priority: number; // higher = more urgent
  severity: RiskLevel;
  category: 'Critical Recovery' | 'Recovery Plan' | 'Zero Margin' | 'Safe Cushion' | 'Getting Started';
  title: string;
  detail: string;
  actionHint: string;
  metrics: AttendanceMetrics;
}

export interface WeeklyTrendPoint {
  weekLabel: string;
  weekIndex: number;
  conducted: number;
  attended: number;
  missed: number;
  weeklyPercentage: number;
  cumulativePercentage: number;
}

export interface OverallSummary {
  totalConducted: number;
  totalAttended: number;
  totalMissed: number;
  overallPercentage: number | null;
  subjectsCount: number;
  subjectsBelowThreshold: number;
  subjectsCritical: number;
  subjectsBorderline: number;
  subjectsSafe: number;
  subjectsNoData: number;
  requiredOverallConsecutive: number | null;
  maxOverallMissable: number;
}

export interface CampusPulseState {
  version: number;
  updatedAt: string;
  settings: StudentSettings;
  subjects: Subject[];
  schedule: ScheduleSlot[];
}

export type NavigationView = 'dashboard' | 'subjects' | 'planner' | 'insights' | 'settings';
