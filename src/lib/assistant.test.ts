import { describe, it, expect, afterEach } from 'vitest';
import type { Server } from 'http';
import {
  buildAssistantContext,
  validateProposedAction,
  applyTaskStatusChange,
  parseRawFunctionCall,
  runOfflineAssistantFallback,
} from './assistant';
import { calculateReadiness } from './engine';
import { createApp } from '../../server';
import type { UserProfile, RoadmapTask, OpportunityItem } from '../types';
import type { WeeklyActionItemState } from './storage';
import { StorageService } from './storage';


const mockProfile: UserProfile = {
  personaId: 'aarav',
  name: 'Aarav Sharma',
  preferredName: 'Aarav',
  education: 'B.Tech',
  branch: 'Computer Science',
  academicYear: '4th Year',
  graduationYear: '2027',
  skills: [
    {
      skillName: 'TypeScript',
      selfReportedLevel: 3,
      evidenceLevel: 3,
      targetLevel: 4,
      assessedAt: '2026-10-01',
    },
    {
      skillName: 'PostgreSQL & SQL',
      selfReportedLevel: 1,
      evidenceLevel: 1,
      targetLevel: 4,
      assessedAt: '2026-10-01',
    },
    {
      skillName: 'Docker & Cloud',
      selfReportedLevel: 1,
      evidenceLevel: 0,
      targetLevel: 3,
      assessedAt: '2026-10-01',
    },
    {
      skillName: 'System Architecture',
      selfReportedLevel: 2,
      evidenceLevel: 1,
      targetLevel: 4,
      assessedAt: '2026-10-01',
    },
  ],
  languages: ['TypeScript', 'Python'],
  experienceSummary: 'Student developer',
  projectsCount: 2,
  certifications: [],
  interests: ['Backend Systems'],
  workType: 'hybrid',
  learningStyle: 'hands-on projects',
  weeklyHours: 10,
  preferredDomain: 'Backend',
  desiredRole: 'Backend Developer',
  shortTermGoal: 'Land internship',
  longTermGoal: 'Backend Developer',
  uncertaintyScore: 4,
};

const mockTasks: RoadmapTask[] = [
  {
    id: 'task-1',
    roadmapId: 'rm-aarav',
    week: 1,
    title: 'PostgreSQL indexing drills',
    description: 'Practice B-tree indexes',
    skillTag: 'PostgreSQL & SQL',
    estHours: 4,
    deliverable: 'SQL script',
    status: 'overdue',
    dueWeek: 1,
  },
  {
    id: 'task-2',
    roadmapId: 'rm-aarav',
    week: 2,
    title: 'Dockerize Node API',
    description: 'Build multi-stage Dockerfile',
    skillTag: 'Docker & Cloud',
    estHours: 5,
    deliverable: 'Dockerfile',
    status: 'pending',
    dueWeek: 2,
  },
  {
    id: 'task-3',
    roadmapId: 'rm-aarav',
    week: 1,
    title: 'TypeScript REST starter',
    description: 'Set up Express with TypeScript',
    skillTag: 'TypeScript',
    estHours: 3,
    deliverable: 'Repo',
    status: 'completed',
    dueWeek: 1,
    completedAt: '2026-09-20T00:00:00.000Z',
  },
];

const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
const mockOpportunities: OpportunityItem[] = [
  {
    id: 'op-1',
    name: 'Campus Backend Hackathon',
    type: 'Hackathon',
    deadline: futureDate,
    eligibility: 'College students',
    skillsNeeded: ['TypeScript', 'PostgreSQL & SQL'],
    link: 'https://example.com/hackathon',
    isSample: true,
  },
];

const mockWeeklyActions: WeeklyActionItemState[] = [
  {
    id: 'wa-1',
    title: 'PostgreSQL indexing drills',
    type: 'roadmap',
    description: 'Finish overdue indexing work',
    status: 'active',
    dueDate: 'This week',
  },
];

describe('Ask CareerOS - Action Validation & Confirm Flow', () => {
  it('rejects unknown action names and direct score tampering', () => {
    expect(parseRawFunctionCall('set_score', { score: 100 })).toBeNull();
    const res = validateProposedAction(
      { name: 'delete_everything', args: {} },
      { tasks: mockTasks, profile: mockProfile }
    );
    expect(res.valid).toBe(false);
  });

  it('rejects non-existent task IDs for complete_task and reopen_task', () => {
    const resComplete = validateProposedAction(
      { name: 'complete_task', args: { taskId: 'task-does-not-exist' } },
      { tasks: mockTasks, profile: mockProfile }
    );
    expect(resComplete.valid).toBe(false);

    const resReopen = validateProposedAction(
      { name: 'reopen_task', args: { taskId: 'missing-id' } },
      { tasks: mockTasks, profile: mockProfile }
    );
    expect(resReopen.valid).toBe(false);
  });

  it('rejects unsafe URLs and out-of-range weekly hours', () => {
    const badLink = validateProposedAction(
      {
        name: 'add_opportunity',
        args: {
          name: 'Suspicious Event',
          type: 'Event',
          deadline: '2026-12-20',
          skills: ['SQL'],
          link: 'javascript:alert(1)',
        },
      },
      { tasks: mockTasks, profile: mockProfile }
    );
    expect(badLink.valid).toBe(false);

    const tooManyHours = validateProposedAction(
      { name: 'set_weekly_hours', args: { hours: 40 } },
      { tasks: mockTasks, profile: mockProfile }
    );
    expect(tooManyHours.valid).toBe(false);

    const tooFewHours = validateProposedAction(
      { name: 'set_weekly_hours', args: { hours: 2 } },
      { tasks: mockTasks, profile: mockProfile }
    );
    expect(tooFewHours.valid).toBe(false);
  });

  it('enforces confirm-before-change for mutating actions and auto-runs navigate/open_compare', () => {
    const mutatingActions = [
      { name: 'complete_task', args: { taskId: 'task-1' } },
      { name: 'reopen_task', args: { taskId: 'task-3' } },
      { name: 'adjust_plan', args: {} },
      {
        name: 'add_opportunity',
        args: {
          name: 'Cloud Sprint',
          type: 'Hackathon',
          deadline: '2026-12-15',
          skills: ['Docker'],
          link: 'https://example.com',
        },
      },
      { name: 'set_weekly_hours', args: { hours: 12 } },
      { name: 'set_target_job', args: { jobId: 'cloud-engineer' } },
    ];

    for (const raw of mutatingActions) {
      const res = validateProposedAction(raw, { tasks: mockTasks, profile: mockProfile });
      expect(res.valid).toBe(true);
      if (res.valid) {
        expect(res.needsConfirm).toBe(true);
      }
    }

    const nonMutatingActions = [
      { name: 'navigate', args: { page: 'roadmap' } },
      { name: 'open_compare', args: { jobA: 'Backend Developer', jobB: 'Cloud Engineer' } },
      { name: 'start_interview_practice', args: { role: 'Backend Developer' } },
    ];

    for (const raw of nonMutatingActions) {
      const res = validateProposedAction(raw, { tasks: mockTasks, profile: mockProfile });
      expect(res.valid).toBe(true);
      if (res.valid) {
        expect(res.needsConfirm).toBe(false);
      }
    }
  });
});

describe('Ask CareerOS - State Updates & Context Builder', () => {
  it('updates task status and recalculates deterministic Job Ready Score after complete_task', () => {
    const beforeScore = calculateReadiness(mockProfile.skills, mockTasks).overallReadiness;
    const { updatedTasks, updatedTask, newReadinessScore } = applyTaskStatusChange(
      mockTasks,
      mockProfile,
      'task-1',
      'completed'
    );

    expect(updatedTask?.status).toBe('completed');
    expect(updatedTasks.find((t) => t.id === 'task-1')?.status).toBe('completed');
    expect(newReadinessScore).toBeGreaterThan(beforeScore);
  });

  it('builds concise context with score breakdown, top 3 gaps, tasks, opportunities, and weekly plan', () => {
    const ctx = buildAssistantContext({
      activeTab: 'roadmap',
      profile: mockProfile,
      tasks: mockTasks,
      opportunities: mockOpportunities,
      weeklyActions: mockWeeklyActions,
    });

    expect(ctx.currentPage).toBe('roadmap');
    expect(ctx.targetJob).toBe('Backend Developer');
    expect(ctx.readiness.overall).toBeGreaterThan(0);
    expect(ctx.topSkillGaps.length).toBe(3);
    expect(ctx.topSkillGaps[0].gap).toBeGreaterThanOrEqual(ctx.topSkillGaps[1].gap);
    expect(ctx.overdueTasks).toHaveLength(1);
    expect(ctx.overdueTasks[0].id).toBe('task-1');
    expect(ctx.nextTasks).toHaveLength(1);
    expect(ctx.upcomingOpportunities).toHaveLength(1);
    expect(ctx.upcomingOpportunities[0].daysLeft).toBeGreaterThanOrEqual(1);
    expect(ctx.weeklyActionPlan).toHaveLength(1);
  });

  it('supports rule-based offline demo commands', () => {
    const ctx = buildAssistantContext({
      activeTab: 'command',
      profile: mockProfile,
      tasks: mockTasks,
      opportunities: mockOpportunities,
      weeklyActions: mockWeeklyActions,
    });

    const navRes = runOfflineAssistantFallback('open roadmap', ctx);
    expect(navRes.mode).toBe('offline-demo');
    expect(navRes.proposedActions).toEqual([{ name: 'navigate', args: { page: 'roadmap' } }]);

    const scoreRes = runOfflineAssistantFallback('show my score', ctx);
    expect(scoreRes.mode).toBe('offline-demo');
    expect(scoreRes.reply).toContain(`${ctx.readiness.overall}%`);

    const nextRes = runOfflineAssistantFallback('what is next', ctx);
    expect(nextRes.mode).toBe('offline-demo');
    expect(nextRes.reply).toContain('PostgreSQL indexing drills');
  });
});

describe('POST /api/assistant/chat - Validation, Offline Mode & Rate Limit', () => {
  let server: Server | null = null;

  afterEach(async () => {
    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
      server = null;
    }
  });

  async function startTestServer(maxRequestsPerMin = 20) {
    const testApp = createApp({ aiClient: null, maxRequestsPerMin });
    return await new Promise<{ baseUrl: string }>((resolve) => {
      server = testApp.listen(0, '127.0.0.1', () => {
        const addr = server!.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        resolve({ baseUrl: `http://127.0.0.1:${port}` });
      });
    });
  }

  it('returns 400 for messages over 2,000 characters and missing context', async () => {
    const { baseUrl } = await startTestServer(20);
    const ctx = buildAssistantContext({
      activeTab: 'command',
      profile: mockProfile,
      tasks: mockTasks,
      opportunities: mockOpportunities,
      weeklyActions: mockWeeklyActions,
    });

    const tooLongRes = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'a'.repeat(2005) }],
        context: ctx,
      }),
    });
    expect(tooLongRes.status).toBe(400);
    const errBody = await tooLongRes.json();
    expect(errBody.error).toBeTruthy();

    const missingCtxRes = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'hello' }],
      }),
    });
    expect(missingCtxRes.status).toBe(400);
  });

  it('returns offline-demo responses and enforces rate limiting with 429', async () => {
    const { baseUrl } = await startTestServer(2);
    const ctx = buildAssistantContext({
      activeTab: 'command',
      profile: mockProfile,
      tasks: mockTasks,
      opportunities: mockOpportunities,
      weeklyActions: mockWeeklyActions,
    });

    const payload = JSON.stringify({
      messages: [{ role: 'user', content: 'open roadmap' }],
      context: ctx,
    });

    const r1 = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    expect(r1.status).toBe(200);
    const body1 = await r1.json();
    expect(body1.mode).toBe('offline-demo');
    expect(body1.proposedActions).toEqual([{ name: 'navigate', args: { page: 'roadmap' } }]);

    const r2 = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    expect(r2.status).toBe(200);

    // 3rd request exceeds maxRequestsPerMin = 2
    const r3 = await fetch(`${baseUrl}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    expect(r3.status).toBe(429);
    const body3 = await r3.json();
    expect(body3.error).toContain('Too many requests');
  });
});

describe('Persona Switching & State Initialization', () => {
  it('correctly initializes and switches between personas (aarav, priya, sneha, blank)', () => {
    const initialState = StorageService.getInitialState();
    expect(initialState.activePersonaId).toBe('aarav');
    expect(initialState.profiles.aarav.name).toContain('Aarav');
    expect(initialState.profiles.priya.name).toContain('Priya');
    expect(initialState.profiles.sneha.name).toContain('Sneha');
    expect(initialState.profiles.blank.name).toContain('New Explorer');

    // Simulate persona switch
    const stateAfterSwitchToPriya = {
      ...initialState,
      activePersonaId: 'priya' as const,
    };
    expect(stateAfterSwitchToPriya.activePersonaId).toBe('priya');
    expect(stateAfterSwitchToPriya.profiles[stateAfterSwitchToPriya.activePersonaId].desiredRole).toBe('Data Analyst');

    const stateAfterSwitchToSneha = {
      ...initialState,
      activePersonaId: 'sneha' as const,
    };
    expect(stateAfterSwitchToSneha.activePersonaId).toBe('sneha');
    expect(stateAfterSwitchToSneha.profiles[stateAfterSwitchToSneha.activePersonaId].education).toBe('Class 10 Student');
  });
});

