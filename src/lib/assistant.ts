import type {
  UserProfile,
  RoadmapTask,
  OpportunityItem,
} from '../types';
import type { WeeklyActionItemState } from './storage';
import {
  calculateReadiness,
  effectiveLevel,
  evaluateOpportunities,
} from './engine';
import { getSimpleJobName } from './constants';
import {
  ProposedAction,
  ProposedActionSchema,
  AssistantContext,
  WorkspacePage,
  PAGE_LABELS,
  resolveAllowedJob,
  requiresConfirmation,
} from './assistantProtocol';

export * from './assistantProtocol';

export interface BuildAssistantContextParams {
  activeTab: WorkspacePage;
  profile: UserProfile;
  tasks: RoadmapTask[];
  opportunities: OpportunityItem[];
  weeklyActions: WeeklyActionItemState[];
}

export function buildAssistantContext({
  activeTab,
  profile,
  tasks,
  opportunities,
  weeklyActions,
}: BuildAssistantContextParams): AssistantContext {
  const readiness = calculateReadiness(profile.skills, tasks);

  const topSkillGaps = [...profile.skills]
    .map((s) => {
      const eff = effectiveLevel(s);
      const target = s.targetLevel || 3;
      const gap = Number(Math.max(0, target - eff).toFixed(1));
      return {
        skill: s.skillName,
        effectiveLevel: eff,
        targetLevel: target,
        gap,
      };
    })
    .filter((item) => item.gap > 0)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 3);

  const sortedTasks = [...tasks].sort((a, b) => a.week - b.week);

  const overdueTasks = sortedTasks
    .filter((t) => t.status === 'overdue')
    .slice(0, 8)
    .map((t) => ({
      id: t.id,
      title: t.title,
      week: t.week,
      estHours: t.estHours,
    }));

  const nextTasks = sortedTasks
    .filter((t) => t.status !== 'completed' && t.status !== 'overdue')
    .slice(0, 6)
    .map((t) => ({
      id: t.id,
      title: t.title,
      week: t.week,
      status: t.status,
      estHours: t.estHours,
    }));

  const evaluatedOps = evaluateOpportunities(opportunities, profile.skills)
    .slice(0, 5)
    .map((op) => ({
      name: op.name,
      type: op.type,
      daysLeft: op.daysLeft,
      urgencyTag: op.urgencyTag,
      matchPct: op.matchPct,
    }));

  const compactWeeklyPlan = weeklyActions.slice(0, 6).map((item) => ({
    id: item.id,
    title: item.title,
    type: item.type,
    status: item.status,
    dueDate: item.dueDate,
  }));

  return {
    currentPage: activeTab,
    personaSummary: {
      personaId: profile.personaId,
      name: profile.preferredName || profile.name,
      education: profile.education,
      branch: profile.branch,
      academicYear: profile.academicYear,
      weeklyHours: profile.weeklyHours,
    },
    targetJob: getSimpleJobName(profile.desiredRole),
    readiness: {
      overall: readiness.overallReadiness,
      skillAlignment: readiness.skillAlignment,
      projectEvidence: readiness.projectEvidence,
      learningConsistency: readiness.learningConsistency,
      milestoneProgress: readiness.milestoneProgress,
    },
    topSkillGaps,
    overdueTasks,
    nextTasks,
    upcomingOpportunities: evaluatedOps,
    weeklyActionPlan: compactWeeklyPlan,
  };
}

export interface ValidationStateRef {
  tasks: RoadmapTask[];
  profile: UserProfile;
}

export type ActionValidationResult =
  | {
      valid: true;
      action: ProposedAction;
      needsConfirm: boolean;
      summary: string;
    }
  | {
      valid: false;
      reason: string;
    };

export function validateProposedAction(
  rawAction: unknown,
  appState: ValidationStateRef
): ActionValidationResult {
  const parsed = ProposedActionSchema.safeParse(rawAction);
  if (!parsed.success) {
    return {
      valid: false,
      reason: 'That action is not allowed or has invalid inputs.',
    };
  }

  const action = parsed.data;

  switch (action.name) {
    case 'navigate': {
      const label = PAGE_LABELS[action.args.page];
      return {
        valid: true,
        action,
        needsConfirm: requiresConfirmation(action),
        summary: `Go to ${label}`,
      };
    }

    case 'complete_task': {
      const task = appState.tasks.find((t) => t.id === action.args.taskId);
      if (!task) {
        return {
          valid: false,
          reason: `Could not find task with ID "${action.args.taskId}".`,
        };
      }
      return {
        valid: true,
        action,
        needsConfirm: requiresConfirmation(action),
        summary: `Mark Week ${task.week} task "${task.title}" as done`,
      };
    }

    case 'reopen_task': {
      const task = appState.tasks.find((t) => t.id === action.args.taskId);
      if (!task) {
        return {
          valid: false,
          reason: `Could not find task with ID "${action.args.taskId}".`,
        };
      }
      return {
        valid: true,
        action,
        needsConfirm: requiresConfirmation(action),
        summary: `Reopen Week ${task.week} task "${task.title}"`,
      };
    }

    case 'adjust_plan': {
      return {
        valid: true,
        action,
        needsConfirm: requiresConfirmation(action),
        summary: `Rebalance your remaining roadmap tasks for ${appState.profile.weeklyHours} hrs/week`,
      };
    }

    case 'add_opportunity': {
      return {
        valid: true,
        action,
        needsConfirm: requiresConfirmation(action),
        summary: `Add ${action.args.type}: "${action.args.name}" (Deadline: ${action.args.deadline})`,
      };
    }

    case 'set_weekly_hours': {
      return {
        valid: true,
        action,
        needsConfirm: requiresConfirmation(action),
        summary: `Change weekly study time to ${action.args.hours} hours/week`,
      };
    }

    case 'set_target_job': {
      const resolved = resolveAllowedJob(action.args.jobId);
      if (!resolved) {
        return {
          valid: false,
          reason: `"${action.args.jobId}" is not in the supported job list.`,
        };
      }
      return {
        valid: true,
        action: { name: 'set_target_job', args: { jobId: resolved.id } },
        needsConfirm: requiresConfirmation(action),
        summary: `Change your target job to ${resolved.title}`,
      };
    }

    case 'start_interview_practice': {
      const resolved = resolveAllowedJob(action.args.role);
      const roleTitle = resolved ? resolved.title : getSimpleJobName(action.args.role);
      return {
        valid: true,
        action: { name: 'start_interview_practice', args: { role: roleTitle } },
        needsConfirm: requiresConfirmation(action),
        summary: `Start practice interview for ${roleTitle}`,
      };
    }

    case 'open_compare': {
      const resolvedA = resolveAllowedJob(action.args.jobA);
      const resolvedB = resolveAllowedJob(action.args.jobB);
      const jobA = resolvedA ? resolvedA.title : getSimpleJobName(action.args.jobA);
      const jobB = resolvedB ? resolvedB.title : getSimpleJobName(action.args.jobB);
      return {
        valid: true,
        action: { name: 'open_compare', args: { jobA, jobB } },
        needsConfirm: requiresConfirmation(action),
        summary: `Compare ${jobA} vs ${jobB}`,
      };
    }
  }
}

export function getStarterChipsForPage(
  page: WorkspacePage,
  profile: UserProfile,
  topGapSkill?: string
): string[] {
  const role = getSimpleJobName(profile.desiredRole);
  switch (page) {
    case 'command':
      return [
        'Show my score breakdown',
        'What is next on my plan?',
        'Adjust my plan to fit my weekly hours',
      ];
    case 'discovery':
      return [
        `Why does ${role} fit me?`,
        'Compare Backend Developer and Cloud Engineer',
        'Set my weekly hours to 10',
      ];
    case 'xray':
      return [
        topGapSkill ? `How do I improve ${topGapSkill}?` : 'What are my top 3 skill gaps?',
        `Compare ${role} and Full-Stack Developer`,
        'Open my plan',
      ];
    case 'roadmap':
      return [
        'What is next on my plan?',
        'Adjust my plan',
        'Change weekly hours to 12',
      ];
    case 'opportunities':
      return [
        'Which opportunity is due soonest?',
        'Add a hackathon to my tracker',
        'How can I raise my skill match?',
      ];
    case 'proof':
      return [
        topGapSkill ? `Project idea to prove ${topGapSkill}` : `Starter project for ${role}`,
        'How do projects boost my Job Ready Score?',
        'Open opportunities',
      ];
    case 'mentor':
      return [
        `Start interview practice for ${role}`,
        'Show my score',
        'What should I focus on this week?',
      ];
  }
}

export function applyTaskStatusChange(
  tasks: RoadmapTask[],
  profile: UserProfile,
  taskId: string,
  nextStatus: 'completed' | 'pending'
): {
  updatedTasks: RoadmapTask[];
  updatedTask: RoadmapTask | null;
  newReadinessScore: number;
} {
  let updatedTask: RoadmapTask | null = null;
  const updatedTasks = tasks.map((t) => {
    if (t.id !== taskId) return t;
    updatedTask = {
      ...t,
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined,
    };
    return updatedTask;
  });

  const readiness = calculateReadiness(profile.skills, updatedTasks);
  return {
    updatedTasks,
    updatedTask,
    newReadinessScore: readiness.overallReadiness,
  };
}

