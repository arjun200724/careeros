import { UserProfile, RoadmapTask, SkillEvidence, MentorMessage, OpportunityItem } from '../types';

const CURRENT_SCHEMA_VERSION = 4;

export interface StorageState {
  schemaVersion: number;
  activePersonaId: 'aarav' | 'priya' | 'sneha' | 'blank';
  profiles: Record<'aarav' | 'priya' | 'sneha' | 'blank', UserProfile>;
  tasks: Record<'aarav' | 'priya' | 'sneha' | 'blank', RoadmapTask[]>;
  evidence: Record<'aarav' | 'priya' | 'sneha' | 'blank', SkillEvidence[]>;
  mentorMessages: Record<'aarav' | 'priya' | 'sneha' | 'blank', MentorMessage[]>;
  opportunities: Record<'aarav' | 'priya' | 'sneha' | 'blank', OpportunityItem[]>;
  weeklyActions: Record<'aarav' | 'priya' | 'sneha' | 'blank', WeeklyActionItemState[]>;
  selectedCareerPathId: Record<'aarav' | 'priya' | 'blank' | 'sneha', string>;
  pendingAgentUpdate?: { type: string; payload: any; description: string } | null;
}

export interface WeeklyActionItemState {
  id: string;
  title: string;
  type: 'roadmap' | 'project' | 'opportunity' | 'interview';
  description: string;
  status: 'active' | 'accepted' | 'skipped' | 'done';
  dueDate: string;
}

const DEFAULT_AARAV_PROFILE: UserProfile = {
  personaId: 'aarav',
  name: 'Aarav Sharma',
  preferredName: 'Aarav',
  education: 'B.Tech Computer Science',
  branch: 'Computer Science & Engineering',
  academicYear: 'Final Year (4th Year)',
  graduationYear: '2027',
  skills: [
    { skillName: 'TypeScript', selfReportedLevel: 3, evidenceLevel: 3, targetLevel: 4, assessedAt: '2 Oct 2026' },
    { skillName: 'React & Vite', selfReportedLevel: 3, evidenceLevel: 3, targetLevel: 4, assessedAt: '2 Oct 2026' },
    { skillName: 'Node.js & Express', selfReportedLevel: 2, evidenceLevel: 2, targetLevel: 4, assessedAt: '2 Oct 2026' },
    { skillName: 'PostgreSQL & SQL', selfReportedLevel: 2, evidenceLevel: 1, targetLevel: 3, assessedAt: '2 Oct 2026' },
    { skillName: 'System Architecture', selfReportedLevel: 2, evidenceLevel: 1, targetLevel: 3, assessedAt: '2 Oct 2026' },
    { skillName: 'Docker & Cloud', selfReportedLevel: 1, evidenceLevel: 1, targetLevel: 3, assessedAt: '2 Oct 2026' }
  ],
  languages: ['JavaScript', 'TypeScript', 'SQL', 'Python', 'Java'],
  experienceSummary: 'Built 3 full-stack hackathon web apps, contributor to open source docs.',
  projectsCount: 4,
  certifications: ['AWS Cloud Practitioner', 'PostgreSQL Developer Basics'],
  interests: ['Distributed Systems', 'Backend Scalability', 'Developer Tooling'],
  workType: 'hybrid',
  learningStyle: 'hands-on projects',
  weeklyHours: 12,
  preferredDomain: 'Software & Cloud',
  desiredRole: 'Backend Developer',
  shortTermGoal: 'Secure a Backend Developer internship or entry-level job',
  longTermGoal: 'Become a lead backend developer building fast web apps',
  uncertaintyScore: 3
};

const DEFAULT_PRIYA_PROFILE: UserProfile = {
  personaId: 'priya',
  name: 'Priya Patel',
  preferredName: 'Priya',
  education: 'Bachelor of Commerce (B.Com)',
  branch: 'Finance & Business Analytics',
  academicYear: 'Recent Graduate',
  graduationYear: '2026',
  skills: [
    { skillName: 'Excel & Advanced Formulas', selfReportedLevel: 4, evidenceLevel: 4, targetLevel: 4, assessedAt: '5 Oct 2026' },
    { skillName: 'SQL & Data Queries', selfReportedLevel: 2, evidenceLevel: 2, targetLevel: 4, assessedAt: '5 Oct 2026' },
    { skillName: 'Python for Data Analysis', selfReportedLevel: 2, evidenceLevel: 1, targetLevel: 3, assessedAt: '5 Oct 2026' },
    { skillName: 'Tableau & Data Viz', selfReportedLevel: 3, evidenceLevel: 2, targetLevel: 4, assessedAt: '5 Oct 2026' },
    { skillName: 'Business Statistics', selfReportedLevel: 3, evidenceLevel: 3, targetLevel: 4, assessedAt: '5 Oct 2026' },
    { skillName: 'Machine Learning Basics', selfReportedLevel: 1, evidenceLevel: 0, targetLevel: 2, assessedAt: '5 Oct 2026' }
  ],
  languages: ['SQL', 'Python', 'R', 'English', 'Hindi'],
  experienceSummary: 'Completed financial forecasting internship, built interactive Tableau dashboards.',
  projectsCount: 2,
  certifications: ['Google Data Analytics Certificate', 'Tableau Desktop Specialist'],
  interests: ['Business Intelligence', 'Customer Churn Analytics', 'Fintech'],
  workType: 'remote',
  learningStyle: 'structured courses',
  weeklyHours: 15,
  preferredDomain: 'Data & Analytics',
  desiredRole: 'Data Analyst',
  shortTermGoal: 'Transition into a Junior Data Analyst job at a tech company',
  longTermGoal: 'Lead data analytics strategy for a global company',
  uncertaintyScore: 4
};

const DEFAULT_SNEHA_PROFILE: UserProfile = {
  personaId: 'sneha',
  name: 'Sneha Verma',
  preferredName: 'Sneha',
  education: 'Class 10 Student',
  branch: 'Secondary School',
  academicYear: 'Class 10',
  graduationYear: '2028',
  skills: [
    { skillName: 'Mathematics', selfReportedLevel: 4, evidenceLevel: 3, targetLevel: 4, assessedAt: '15 Oct 2026' },
    { skillName: 'Science & Logic', selfReportedLevel: 4, evidenceLevel: 3, targetLevel: 4, assessedAt: '15 Oct 2026' },
    { skillName: 'Basic Coding / HTML', selfReportedLevel: 2, evidenceLevel: 2, targetLevel: 3, assessedAt: '15 Oct 2026' },
    { skillName: 'Problem Solving', selfReportedLevel: 3, evidenceLevel: 3, targetLevel: 4, assessedAt: '15 Oct 2026' }
  ],
  languages: ['English', 'Hindi'],
  experienceSummary: 'Class 10 student interested in science experiments, math puzzles, and basic website design.',
  projectsCount: 1,
  certifications: ['School Science Fair Winner'],
  interests: ['Science', 'Computers', 'Gadgets', 'Math'],
  workType: 'onsite',
  learningStyle: 'hands-on projects',
  weeklyHours: 8,
  preferredDomain: 'High School Streams & Foundation',
  desiredRole: 'Future Tech Student (MPC Stream)',
  shortTermGoal: 'Choose the best Class 10 stream and build strong study habits',
  longTermGoal: 'Pursue engineering or computer science in college',
  uncertaintyScore: 6
};

const DEFAULT_BLANK_PROFILE: UserProfile = {
  personaId: 'blank',
  name: 'New Explorer',
  preferredName: 'Explorer',
  education: 'Undergraduate Degree',
  branch: 'General',
  academicYear: '2nd Year',
  graduationYear: '2028',
  skills: [
    { skillName: 'Problem Solving', selfReportedLevel: 2, evidenceLevel: 1, targetLevel: 4, assessedAt: '10 Oct 2026' },
    { skillName: 'Communication', selfReportedLevel: 3, evidenceLevel: 2, targetLevel: 4, assessedAt: '10 Oct 2026' }
  ],
  languages: ['English'],
  experienceSummary: 'Exploring career paths and building foundational skills.',
  projectsCount: 0,
  certifications: [],
  interests: ['Technology', 'Product', 'Innovation'],
  workType: 'hybrid',
  learningStyle: 'hands-on projects',
  weeklyHours: 10,
  preferredDomain: 'Software & Tech',
  desiredRole: 'Full-Stack Developer',
  shortTermGoal: 'Discover top career options and build a 12-week plan',
  longTermGoal: 'Build a fulfilling career in tech',
  uncertaintyScore: 7
};

const DEFAULT_TASKS_AARAV: RoadmapTask[] = [
  { id: 't1', roadmapId: 'r-aarav', week: 1, title: 'Learn Node.js async code', description: 'See how Node handles many requests at the same time.', skillTag: 'Node.js & Express', estHours: 6, deliverable: 'Fast server script', status: 'overdue', dueWeek: 1 },
  { id: 't1b', roadmapId: 'r-aarav', week: 1, title: 'Write clean TypeScript code', description: 'Use types so your code has fewer bugs.', skillTag: 'TypeScript', estHours: 5, deliverable: 'Type test file', status: 'overdue', dueWeek: 1 },
  { id: 't2', roadmapId: 'r-aarav', week: 2, title: 'Speed up database queries', description: 'Learn how indexes make data lookups much faster.', skillTag: 'PostgreSQL & SQL', estHours: 6, deliverable: 'SQL speed report', status: 'overdue', dueWeek: 2 },
  { id: 't2b', roadmapId: 'r-aarav', week: 2, title: 'Save database changes safely', description: 'Use database tools to update tables without errors.', skillTag: 'PostgreSQL & SQL', estHours: 5, deliverable: 'Migration test script', status: 'pending', dueWeek: 2 },
  { id: 't3', roadmapId: 'r-aarav', week: 3, title: 'Block web spam with limits', description: 'Stop users from spamming your website requests.', skillTag: 'Node.js & Express', estHours: 7, deliverable: 'Rate limiter code', status: 'pending', dueWeek: 3 },
  { id: 't3b', roadmapId: 'r-aarav', week: 3, title: 'Log errors cleanly', description: 'Write error logs so you can fix bugs fast.', skillTag: 'Node.js & Express', estHours: 5, deliverable: 'Error log file', status: 'pending', dueWeek: 3 }
];

const DEFAULT_TASKS_PRIYA: RoadmapTask[] = [
  { id: 'tp1', roadmapId: 'r-priya', week: 1, title: 'Master SQL window functions', description: 'Rank and group data like a pro data analyst.', skillTag: 'SQL & Data Queries', estHours: 6, deliverable: 'SQL report script', status: 'completed', dueWeek: 1, completedAt: '2 Oct 2026' },
  { id: 'tp2', roadmapId: 'r-priya', week: 2, title: 'Clean data files with Python', description: 'Fix messy spreadsheets and missing values using code.', skillTag: 'Python for Data Analysis', estHours: 6, deliverable: 'Clean notebook file', status: 'completed', dueWeek: 2, completedAt: '10 Oct 2026' }
];

const DEFAULT_TASKS_SNEHA: RoadmapTask[] = [
  { id: 'ts1', roadmapId: 'r-sneha', week: 1, title: 'Strengthen Algebra & Quadratic Equations', description: 'Solve foundational math equations for science and engineering readiness.', skillTag: 'Mathematics', estHours: 4, deliverable: 'Math practice problem sheet', status: 'completed', dueWeek: 1, completedAt: '18 Oct 2026' },
  { id: 'ts2', roadmapId: 'r-sneha', week: 2, title: 'Build a Basic HTML Personal Webpage', description: 'Learn HTML headings, paragraphs, and links to showcase your science projects.', skillTag: 'Basic Coding / HTML', estHours: 4, deliverable: 'index.html webpage file', status: 'in_progress', dueWeek: 2 },
  { id: 'ts3', roadmapId: 'r-sneha', week: 3, title: 'Physics Motion & Force Experiments', description: 'Understand speed, acceleration, and Newton laws with home experiments.', skillTag: 'Science & Logic', estHours: 5, deliverable: 'Science experiment lab notes', status: 'pending', dueWeek: 3 }
];

const DEFAULT_TASKS_BLANK: RoadmapTask[] = [
  { id: 'tb1', roadmapId: 'r-blank', week: 1, title: 'Define your career goals', description: 'Pick your dream job and review your skills.', skillTag: 'Problem Solving', estHours: 6, deliverable: 'Career goal notes', status: 'in_progress', dueWeek: 1 }
];

const DEFAULT_EVIDENCE_AARAV: SkillEvidence[] = [
  {
    id: 'ev-1',
    title: 'High-Speed E-Commerce API Server',
    description: 'Built a backend server with user logins, request limits, and fast database tables.',
    technologies: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis', 'Docker'],
    repoUrl: 'https://github.com/aarav/ecommerce-gateway',
    contribution: 'Wrote all backend code and database setup.',
    challenges: 'Handling many shoppers buying items at the exact same time.',
    outcomes: 'Handled 1,200 requests per second with super fast response times.',
    rubricScores: { technicalRelevance: 18, implementationDepth: 19, problemSolving: 18, complexity: 17, clarity: 18 },
    totalScore: 90,
    evidenceLevel: 4,
    createdAt: '12 Oct 2026'
  }
];

const DEFAULT_EVIDENCE_PRIYA: SkillEvidence[] = [
  {
    id: 'ev-p1',
    title: 'Retail Sales & Customer Dashboard',
    description: 'Analyzed 500k sales records using SQL and Python to find why customers leave.',
    technologies: ['SQL', 'Python', 'Pandas', 'Tableau'],
    repoUrl: 'https://github.com/priya/retail-churn-analysis',
    contribution: 'Cleaned data and built interactive Tableau charts.',
    challenges: 'Fixing messy date formats across different store records.',
    outcomes: 'Found top reasons customers leave, helping boost retention by 14%.',
    rubricScores: { technicalRelevance: 17, implementationDepth: 18, problemSolving: 17, complexity: 16, clarity: 19 },
    totalScore: 87,
    evidenceLevel: 4,
    createdAt: '15 Oct 2026'
  }
];

const DEFAULT_OPPORTUNITIES_AARAV: OpportunityItem[] = [
  {
    id: 'op-1',
    name: 'National Student Hackathon 2026',
    type: 'Hackathon',
    deadline: '2026-12-08',
    eligibility: 'Open to all undergraduate engineering students.',
    skillsNeeded: ['TypeScript', 'Node.js', 'React & Vite'],
    link: 'https://example.com/hackathon',
    whyFitAi: 'AI fit analysis: Matches your TypeScript and full-stack hackathon project experience.',
    isSample: true
  },
  {
    id: 'op-2',
    name: 'Cloud Backend Engineering Internship',
    type: 'Internship',
    deadline: '2026-12-15',
    eligibility: 'Final year B.Tech CSE students.',
    skillsNeeded: ['Node.js & Express', 'PostgreSQL & SQL', 'Docker & Cloud'],
    link: 'https://example.com/internship',
    whyFitAi: 'AI fit analysis: Directly aligns with your backend roadmap goals and database coursework.',
    isSample: true
  },
  {
    id: 'op-3',
    name: 'Open Source Developer Grant',
    type: 'Scholarship',
    deadline: '2026-12-30',
    eligibility: 'Student contributors to developer tools.',
    skillsNeeded: ['TypeScript', 'System Architecture'],
    link: 'https://example.com/grant',
    whyFitAi: 'AI fit analysis: Aligns with your open-source documentation contributor background.',
    isSample: true
  }
];

const DEFAULT_OPPORTUNITIES_PRIYA: OpportunityItem[] = [
  {
    id: 'op-p1',
    name: 'Data Analytics Business Challenge',
    type: 'Hackathon',
    deadline: '2026-12-09',
    eligibility: 'Commerce and analytics graduates.',
    skillsNeeded: ['SQL & Data Queries', 'Tableau & Data Viz'],
    link: 'https://example.com/data-challenge',
    whyFitAi: 'AI fit analysis: Fits your Tableau dashboard and SQL data query skills.',
    isSample: true
  },
  {
    id: 'op-p2',
    name: 'Junior Data Analyst Fellowship',
    type: 'Internship',
    deadline: '2026-12-20',
    eligibility: 'Recent graduates in commerce or tech.',
    skillsNeeded: ['Python for Data Analysis', 'Business Statistics'],
    link: 'https://example.com/analyst-fellowship',
    whyFitAi: 'AI fit analysis: Matches your data cleaning and financial forecasting background.',
    isSample: true
  }
];

const DEFAULT_OPPORTUNITIES_SNEHA: OpportunityItem[] = [
  {
    id: 'op-s1',
    name: 'Junior Science & Coding Olympiad',
    type: 'Event',
    deadline: '2026-12-10',
    eligibility: 'Class 9 and Class 10 school students.',
    skillsNeeded: ['Mathematics', 'Science & Logic'],
    link: 'https://example.com/science-olympiad',
    whyFitAi: 'AI fit analysis: Great match for your math and science aptitude.',
    isSample: true
  },
  {
    id: 'op-s2',
    name: 'Young Web Creators Workshop',
    type: 'Hackathon',
    deadline: '2026-12-22',
    eligibility: 'High school students learning coding.',
    skillsNeeded: ['Basic Coding / HTML', 'Problem Solving'],
    link: 'https://example.com/web-workshop',
    whyFitAi: 'AI fit analysis: Fits your HTML and problem-solving learning plan.',
    isSample: true
  }
];

const DEFAULT_OPPORTUNITIES_BLANK: OpportunityItem[] = [
  {
    id: 'op-b1',
    name: 'Tech Career Discovery Bootcamp',
    type: 'Event',
    deadline: '2026-12-18',
    eligibility: 'All students exploring tech careers.',
    skillsNeeded: ['Problem Solving', 'Communication'],
    link: 'https://example.com/bootcamp',
    whyFitAi: 'AI fit analysis: Good starting point for general career exploration.',
    isSample: true
  }
];

const DEFAULT_WEEKLY_ACTIONS_AARAV = [
  { id: 'wa-1', title: 'Learn Node.js async code', type: 'roadmap' as const, description: 'Complete Week 1 task on event loops.', status: 'active' as const, dueDate: '2026-12-07' },
  { id: 'wa-2', title: 'Optimize PostgreSQL query index', type: 'project' as const, description: 'Practice database indexing for weakest skill.', status: 'active' as const, dueDate: '2026-12-08' },
  { id: 'wa-3', title: 'National Student Hackathon 2026', type: 'opportunity' as const, description: 'Upcoming hackathon due in 3 days.', status: 'active' as const, dueDate: '2026-12-08' },
  { id: 'wa-4', title: 'Mock system design interview prep', type: 'interview' as const, description: 'Practice API rate limiter design question.', status: 'active' as const, dueDate: '2026-12-10' }
];

const DEFAULT_WEEKLY_ACTIONS_PRIYA = [
  { id: 'wap-1', title: 'Master SQL window functions', type: 'roadmap' as const, description: 'Complete SQL cohort analysis query script.', status: 'active' as const, dueDate: '2026-12-08' },
  { id: 'wap-2', title: 'Data Analytics Business Challenge', type: 'opportunity' as const, description: 'Submit data visualization dashboard.', status: 'active' as const, dueDate: '2026-12-09' }
];

const DEFAULT_WEEKLY_ACTIONS_SNEHA = [
  { id: 'was-1', title: 'Strengthen Algebra & Quadratic Equations', type: 'roadmap' as const, description: 'Solve 10 quadratic equation practice problems.', status: 'active' as const, dueDate: '2026-12-08' },
  { id: 'was-2', title: 'Junior Science & Coding Olympiad', type: 'opportunity' as const, description: 'Review math and science sample questions.', status: 'active' as const, dueDate: '2026-12-10' }
];

const DEFAULT_WEEKLY_ACTIONS_BLANK = [
  { id: 'wab-1', title: 'Define your career goals', type: 'roadmap' as const, description: 'Complete Career DNA profile.', status: 'active' as const, dueDate: '2026-12-10' }
];

const STORAGE_KEY = 'careeros_state_v4';

export const StorageService = {
  getState(): StorageState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return this.getInitialState();
      }
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
        return this.getInitialState();
      }
      return parsed;
    } catch (err) {
      console.warn('Storage read corrupted, falling back to default:', err);
      return this.getInitialState();
    }
  },

  saveState(state: StorageState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save state:', err);
    }
  },

  getInitialState(): StorageState {
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      activePersonaId: 'aarav',
      profiles: {
        aarav: DEFAULT_AARAV_PROFILE,
        priya: DEFAULT_PRIYA_PROFILE,
        sneha: DEFAULT_SNEHA_PROFILE,
        blank: DEFAULT_BLANK_PROFILE
      },
      tasks: {
        aarav: DEFAULT_TASKS_AARAV,
        priya: DEFAULT_TASKS_PRIYA,
        sneha: DEFAULT_TASKS_SNEHA,
        blank: DEFAULT_TASKS_BLANK
      },
      evidence: {
        aarav: DEFAULT_EVIDENCE_AARAV,
        priya: DEFAULT_EVIDENCE_PRIYA,
        sneha: [],
        blank: []
      },
      mentorMessages: {
        aarav: [
          { id: 'm1', sessionId: 's-aarav', role: 'assistant', content: 'Hello Aarav! Your Job Ready Score is 58%. You missed 3 tasks. How can I help you catch up today?', timestamp: new Date().toISOString() }
        ],
        priya: [
          { id: 'mp1', sessionId: 's-priya', role: 'assistant', content: 'Welcome Priya! Your plan is on track. Ask me anything about your data analytics journey.', timestamp: new Date().toISOString() }
        ],
        sneha: [
          { id: 'ms1', sessionId: 's-sneha', role: 'assistant', content: 'Hi Sneha! Welcome to CareerOS. Are you ready to take the Class 10 stream discovery quiz to find the best course path after Class 10?', timestamp: new Date().toISOString() }
        ],
        blank: [
          { id: 'mb1', sessionId: 's-blank', role: 'assistant', content: 'Welcome to CareerOS! Choose a persona or fill out your profile to begin.', timestamp: new Date().toISOString() }
        ]
      },
      opportunities: {
        aarav: DEFAULT_OPPORTUNITIES_AARAV,
        priya: DEFAULT_OPPORTUNITIES_PRIYA,
        sneha: DEFAULT_OPPORTUNITIES_SNEHA,
        blank: DEFAULT_OPPORTUNITIES_BLANK
      },
      weeklyActions: {
        aarav: DEFAULT_WEEKLY_ACTIONS_AARAV,
        priya: DEFAULT_WEEKLY_ACTIONS_PRIYA,
        sneha: DEFAULT_WEEKLY_ACTIONS_SNEHA,
        blank: DEFAULT_WEEKLY_ACTIONS_BLANK
      },
      selectedCareerPathId: {
        aarav: 'backend-developer',
        priya: 'data-analyst',
        sneha: 'mpc-stream',
        blank: 'full-stack-developer'
      },
      pendingAgentUpdate: null
    };
  },

  resetData(): StorageState {
    const fresh = this.getInitialState();
    this.saveState(fresh);
    return fresh;
  }
};
