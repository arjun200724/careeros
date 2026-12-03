export type ProficiencyLevel = 0 | 1 | 2 | 3 | 4;

export interface SkillAssessment {
  skillName: string;
  selfReportedLevel: ProficiencyLevel;
  evidenceLevel: ProficiencyLevel;
  targetLevel: ProficiencyLevel;
  assessedAt: string;
}

export interface UserProfile {
  personaId: 'aarav' | 'priya' | 'sneha' | 'blank';
  name: string;
  preferredName: string;
  education: string;
  branch: string;
  academicYear: string;
  graduationYear: string;
  skills: SkillAssessment[];
  languages: string[];
  experienceSummary: string;
  projectsCount: number;
  certifications: string[];
  interests: string[];
  workType: 'remote' | 'hybrid' | 'onsite';
  learningStyle: 'hands-on projects' | 'videos & documentation' | 'peer study' | 'structured courses';
  weeklyHours: number;
  preferredDomain: string;
  desiredRole: string;
  shortTermGoal: string;
  longTermGoal: string;
  uncertaintyScore: number;
}

export interface CareerPath {
  id: string;
  title: string;
  domain: string;
  rationale: string;
  matchingSkills: string[];
  missingSkills: string[];
  requiredKnowledge: string[];
  difficultyTier: 'Entry' | 'Intermediate' | 'Advanced';
  effortWeeks: number;
  effortAssumptions: string;
  starterProjects: string[];
  challenges: string[];
  nextAction: string;
}

export interface RoadmapTask {
  id: string;
  roadmapId: string;
  week: number;
  title: string;
  description: string;
  skillTag: string;
  estHours: number;
  deliverable: string;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  dueWeek: number;
  completedAt?: string;
}

export interface SkillEvidence {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  repoUrl: string;
  contribution: string;
  challenges: string;
  outcomes: string;
  rubricScores: {
    technicalRelevance: number;
    implementationDepth: number;
    problemSolving: number;
    complexity: number;
    clarity: number;
  };
  totalScore: number;
  evidenceLevel: ProficiencyLevel;
  createdAt: string;
}

export interface MentorMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'ai-generated' | 'offline-demo';
}

export interface OpportunityItem {
  id: string;
  name: string;
  type: 'Hackathon' | 'Internship' | 'Scholarship' | 'Event';
  deadline: string; // ISO date string or formatted like '15 Dec 2026'
  eligibility: string;
  skillsNeeded: string[];
  link: string;
  whyFitAi?: string;
  isSample?: boolean;
}

export interface WeeklyActionItem {
  id: string;
  title: string;
  type: 'roadmap' | 'project' | 'opportunity' | 'interview';
  description: string;
  status: 'active' | 'accepted' | 'skipped' | 'done';
  dueDate: string;
}

export interface ReadinessBreakdown {
  skillAlignment: number;
  projectEvidence: number;
  learningConsistency: number;
  milestoneProgress: number;
  overallReadiness: number;
  componentsActive: number;
}
