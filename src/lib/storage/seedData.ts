import type {
  AttendanceRecord,
  CampusPulseState,
  ScheduleSlot,
  StudentSettings,
  Subject,
} from '../../types/academic';

export const STORAGE_SCHEMA_VERSION = 1;

function buildHistoryForSubject(
  subjectId: string,
  daysOffsetPattern: number[], // day-of-week offsets (0=Mon..5=Sat)
  weeksCount: number,
  statuses: Array<'attended' | 'missed'>,
  topics: string[]
): AttendanceRecord[] {
  // Anchor Week 1 Monday to (weeksCount) weeks before today's Monday
  const today = new Date();
  const jsDay = today.getDay();
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const currentMonday = new Date(today);
  currentMonday.setHours(12, 0, 0, 0);
  currentMonday.setDate(today.getDate() + diffToMonday);

  const startMonday = new Date(currentMonday);
  startMonday.setDate(currentMonday.getDate() - (weeksCount - 1) * 7);

  const records: AttendanceRecord[] = [];
  let idx = 0;

  for (let week = 0; week < weeksCount && idx < statuses.length; week += 1) {
    for (const dayOff of daysOffsetPattern) {
      if (idx >= statuses.length) break;
      const dt = new Date(startMonday);
      dt.setDate(startMonday.getDate() + week * 7 + dayOff);
      const dateStr = dt.toISOString().slice(0, 10);
      records.push({
        id: `${subjectId}-rec-${idx + 1}`,
        date: dateStr,
        status: statuses[idx],
        topic: topics[idx % topics.length],
        createdAt: `${dateStr}T10:00:00.000Z`,
      });
      idx += 1;
    }
  }

  // Return newest first for convenient history inspection
  return records.reverse();
}

export function createDefaultSettings(): StudentSettings {
  return {
    studentName: 'Aarav Deshmukh',
    collegeName: 'Nutan Maharashtra Institute of Engineering and Technology (NMIET)',
    department: 'B.Tech Electronics & Computer Engineering',
    semester: 'Semester 4',
    currentAcademicWeek: 1,
    totalSemesterWeeks: 16,
    attendanceThreshold: 75,
    showRiskWarningsInPlanner: true,
    includeSaturdayInTimetable: false,
  };
}

export function createSeedState(): CampusPulseState {
  const nowIso = new Date().toISOString();

  // 1. Engineering Mathematics III: 27/34 attended (79.41% - Safe, can miss 2)
  const mathStatuses: Array<'attended' | 'missed'> = [
    'attended', 'attended', 'attended', 'attended',
    'attended', 'missed', 'attended', 'attended',
    'attended', 'attended', 'missed', 'attended',
    'attended', 'attended', 'attended', 'missed',
    'attended', 'attended', 'attended', 'attended',
    'missed', 'attended', 'attended', 'attended',
    'attended', 'missed', 'attended', 'attended',
    'attended', 'missed', 'attended', 'attended',
    'attended', 'missed',
  ];
  const mathHistory = buildHistoryForSubject(
    'sub-math',
    [0, 1, 3, 4],
    9,
    mathStatuses,
    [
      'Laplace Transforms & Inverse Properties',
      'Convolution Theorem Applications',
      'Fourier Series Expansion',
      'Half-Range Sine & Cosine Series',
      'Vector Differentiation & Divergence',
      'Stokes Theorem & Surface Integrals',
      'Complex Analytic Functions',
      'Cauchy Integral Formula',
    ]
  );

  // 2. Analog & Digital Electronics: 24/33 attended (72.73% - At Risk, needs 3 consecutive)
  const elecStatuses: Array<'attended' | 'missed'> = [
    'attended', 'attended', 'attended', 'missed',
    'attended', 'attended', 'missed', 'attended',
    'attended', 'missed', 'attended', 'attended',
    'missed', 'attended', 'attended', 'attended',
    'missed', 'missed', 'attended', 'attended',
    'attended', 'missed', 'attended', 'attended',
    'missed', 'attended', 'attended', 'missed',
    'attended', 'attended', 'attended', 'attended',
    'attended',
  ];
  const elecHistory = buildHistoryForSubject(
    'sub-elec',
    [0, 2, 3, 4],
    9,
    elecStatuses,
    [
      'BJT Small-Signal Hybrid-Pi Model',
      'MOSFET Biasing & Amplifier Topologies',
      'Operational Amplifier Feedback Stability',
      'Active Low-Pass & Band-Pass Filters',
      'Karnaugh Map Minimization & Quine-McCluskey',
      'Sequential Flip-Flops & State Diagrams',
      'Synchronous Counter Design',
      'ADC & DAC Resolution Analysis',
    ]
  );

  // 3. Signals and Systems: 15/25 attended (60.00% - Critical, needs 15 consecutive)
  const sigStatuses: Array<'attended' | 'missed'> = [
    'attended', 'attended', 'missed',
    'attended', 'missed', 'attended',
    'missed', 'missed', 'attended',
    'attended', 'missed', 'attended',
    'missed', 'attended', 'missed',
    'attended', 'missed', 'attended',
    'attended', 'missed', 'missed',
    'attended', 'attended', 'attended',
    'attended',
  ];
  const sigHistory = buildHistoryForSubject(
    'sub-sig',
    [0, 2, 4],
    9,
    sigStatuses,
    [
      'Continuous & Discrete-Time Signal Classification',
      'LTI System Impulse Response & Convolution',
      'Continuous-Time Fourier Transform Pairs',
      'Frequency Response & Bode Analysis',
      'Sampling Theorem & Aliasing Conditions',
      'Region of Convergence in Z-Transform',
      'Discrete-Time System Stability',
      'State-Space System Representation',
    ]
  );

  // 4. Data Structures & Algorithms: 29/33 attended (87.88% - Safe, can miss 5)
  const dsaStatuses: Array<'attended' | 'missed'> = [
    'attended', 'attended', 'attended', 'attended',
    'attended', 'attended', 'attended', 'missed',
    'attended', 'attended', 'attended', 'attended',
    'attended', 'attended', 'missed', 'attended',
    'attended', 'attended', 'attended', 'attended',
    'attended', 'missed', 'attended', 'attended',
    'attended', 'attended', 'attended', 'attended',
    'missed', 'attended', 'attended', 'attended',
    'attended',
  ];
  const dsaHistory = buildHistoryForSubject(
    'sub-dsa',
    [0, 1, 2, 4],
    9,
    dsaStatuses,
    [
      'Asymptotic Complexity & Recurrence Relations',
      'Doubly Linked Lists & Cache Locality',
      'Monotonic Stacks & Queue Patterns',
      'Binary Search Trees & Rotations',
      'AVL Tree Balancing & Height Proofs',
      'Binary Heaps & Priority Queue Operations',
      'Graph Traversals (BFS, DFS & Topological Sort)',
      'Dijkstra Shortest Path & Minimum Spanning Trees',
    ]
  );

  // 5. Foundations of Data Science: 18/24 attended (75.00% - Borderline, 0 missable)
  const dsStatuses: Array<'attended' | 'missed'> = [
    'attended', 'attended', 'missed',
    'attended', 'attended', 'attended',
    'missed', 'attended', 'attended',
    'attended', 'missed', 'attended',
    'attended', 'missed', 'attended',
    'attended', 'attended', 'missed',
    'attended', 'attended', 'missed',
    'attended', 'attended', 'attended',
  ];
  const dsHistory = buildHistoryForSubject(
    'sub-ds',
    [1, 3, 5],
    8,
    dsStatuses,
    [
      'Exploratory Data Analysis & Distribution Skew',
      'Probability Distributions & Central Limit Theorem',
      'Hypothesis Testing & p-Value Interpretation',
      'Ordinary Least Squares Regression Diagnostics',
      'Regularization (Ridge & Lasso Trade-offs)',
      'Logistic Regression & ROC-AUC Curves',
      'Decision Trees & Entropy Gain',
      'Cross-Validation & Bias-Variance Decomposition',
    ]
  );

  const subjects: Subject[] = [
    {
      id: 'sub-math',
      name: 'Engineering Mathematics III',
      code: 'MA204',
      faculty: 'Dr. Rajesh Kulkarni',
      weeklyLectures: 4,
      conducted: mathHistory.length,
      attended: mathHistory.filter((r) => r.status === 'attended').length,
      history: mathHistory,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sub-elec',
      name: 'Analog & Digital Electronics',
      code: 'EC201',
      faculty: 'Prof. Meera Nair',
      weeklyLectures: 4,
      conducted: elecHistory.length,
      attended: elecHistory.filter((r) => r.status === 'attended').length,
      history: elecHistory,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sub-sig',
      name: 'Signals and Systems',
      code: 'EC205',
      faculty: 'Dr. Vikram Joshi',
      weeklyLectures: 3,
      conducted: sigHistory.length,
      attended: sigHistory.filter((r) => r.status === 'attended').length,
      history: sigHistory,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sub-dsa',
      name: 'Data Structures & Algorithms',
      code: 'CS202',
      faculty: 'Prof. Ananya Sharma',
      weeklyLectures: 4,
      conducted: dsaHistory.length,
      attended: dsaHistory.filter((r) => r.status === 'attended').length,
      history: dsaHistory,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sub-ds',
      name: 'Foundations of Data Science',
      code: 'DS208',
      faculty: 'Dr. Siddharth Menon',
      weeklyLectures: 3,
      conducted: dsHistory.length,
      attended: dsHistory.filter((r) => r.status === 'attended').length,
      history: dsHistory,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const schedule: ScheduleSlot[] = [
    // Monday
    { id: 'slot-mon-1', subjectId: 'sub-math', day: 'Monday', startTime: '09:00', endTime: '10:00', room: 'LH-204', type: 'Lecture' },
    { id: 'slot-mon-2', subjectId: 'sub-sig', day: 'Monday', startTime: '10:15', endTime: '11:15', room: 'EC-108', type: 'Lecture' },
    { id: 'slot-mon-3', subjectId: 'sub-dsa', day: 'Monday', startTime: '11:30', endTime: '12:30', room: 'CS-301', type: 'Lecture' },
    { id: 'slot-mon-4', subjectId: 'sub-elec', day: 'Monday', startTime: '14:00', endTime: '16:00', room: 'ECE Lab 2', type: 'Lab' },

    // Tuesday
    { id: 'slot-tue-1', subjectId: 'sub-dsa', day: 'Tuesday', startTime: '09:00', endTime: '10:00', room: 'CS-301', type: 'Lecture' },
    { id: 'slot-tue-2', subjectId: 'sub-math', day: 'Tuesday', startTime: '10:15', endTime: '11:15', room: 'LH-204', type: 'Tutorial' },
    { id: 'slot-tue-3', subjectId: 'sub-ds', day: 'Tuesday', startTime: '13:30', endTime: '14:30', room: 'DS-210', type: 'Lecture' },

    // Wednesday
    { id: 'slot-wed-1', subjectId: 'sub-elec', day: 'Wednesday', startTime: '09:00', endTime: '10:00', room: 'EC-104', type: 'Lecture' },
    { id: 'slot-wed-2', subjectId: 'sub-sig', day: 'Wednesday', startTime: '10:15', endTime: '11:15', room: 'EC-108', type: 'Lecture' },
    { id: 'slot-wed-3', subjectId: 'sub-dsa', day: 'Wednesday', startTime: '14:00', endTime: '16:00', room: 'Systems Lab 1', type: 'Lab' },

    // Thursday
    { id: 'slot-thu-1', subjectId: 'sub-math', day: 'Thursday', startTime: '09:00', endTime: '10:00', room: 'LH-204', type: 'Lecture' },
    { id: 'slot-thu-2', subjectId: 'sub-elec', day: 'Thursday', startTime: '11:15', endTime: '12:15', room: 'EC-104', type: 'Lecture' },
    { id: 'slot-thu-3', subjectId: 'sub-ds', day: 'Thursday', startTime: '14:00', endTime: '15:30', room: 'Analytics Lab', type: 'Lab' },

    // Friday
    { id: 'slot-fri-1', subjectId: 'sub-sig', day: 'Friday', startTime: '09:30', endTime: '10:30', room: 'EC-108', type: 'Tutorial' },
    { id: 'slot-fri-2', subjectId: 'sub-math', day: 'Friday', startTime: '10:45', endTime: '11:45', room: 'LH-204', type: 'Lecture' },
    { id: 'slot-fri-3', subjectId: 'sub-elec', day: 'Friday', startTime: '13:30', endTime: '14:30', room: 'EC-104', type: 'Lecture' },
    { id: 'slot-fri-4', subjectId: 'sub-dsa', day: 'Friday', startTime: '14:45', endTime: '15:45', room: 'CS-301', type: 'Lecture' },

    // Saturday
    { id: 'slot-sat-1', subjectId: 'sub-ds', day: 'Saturday', startTime: '10:00', endTime: '11:30', room: 'DS-210', type: 'Lecture' },
  ];

  return {
    version: STORAGE_SCHEMA_VERSION,
    updatedAt: nowIso,
    settings: createDefaultSettings(),
    subjects,
    schedule,
  };
}
