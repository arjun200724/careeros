import { SkillAssessment, SkillEvidence, RoadmapTask, ReadinessBreakdown, OpportunityItem } from '../types';

/**
 * Calculates effective proficiency level for a skill.
 */
export function effectiveLevel(assessment: SkillAssessment): number {
  const self = assessment.selfReportedLevel ?? 0;
  const evidence = assessment.evidenceLevel ?? 0;
  return Number((0.35 * self + 0.65 * evidence).toFixed(1));
}

/**
 * Calculates Skill Alignment percentage (0-100).
 */
export function calculateSkillAlignment(skills: SkillAssessment[]): number {
  if (!skills || skills.length === 0) return 0;

  let weightedSum = 0;
  let totalWeight = 0;

  for (const s of skills) {
    const target = s.targetLevel || 4;
    if (target <= 0) continue;
    const eff = effectiveLevel(s);
    const ratio = Math.min(1, eff / target);
    const weight = target;
    weightedSum += weight * ratio;
    totalWeight += weight;
  }

  if (totalWeight === 0) return 0;
  return Number(((weightedSum / totalWeight) * 100).toFixed(1));
}

/**
 * Calculates Project Evidence score (0-100) using evidenceLevel only.
 */
export function calculateProjectEvidenceScore(skills: SkillAssessment[]): number {
  if (!skills || skills.length === 0) return 0;

  let weightedSum = 0;
  let totalWeight = 0;

  for (const s of skills) {
    const target = s.targetLevel || 4;
    if (target <= 0) continue;
    const ev = s.evidenceLevel || 0;
    const ratio = Math.min(1, ev / target);
    const weight = target;
    weightedSum += weight * ratio;
    totalWeight += weight;
  }

  if (totalWeight === 0) return 0;
  return Number(((weightedSum / totalWeight) * 100).toFixed(1));
}

/**
 * Calculates Learning Consistency.
 */
export function calculateLearningConsistency(tasks: RoadmapTask[]): number {
  if (!tasks || tasks.length === 0) return 75;

  const completed = tasks.filter(t => t.status === 'completed').length;
  const overdue = tasks.filter(t => t.status === 'overdue').length;
  const totalEvaluated = completed + overdue;

  if (totalEvaluated === 0) {
    const doneRatio = completed / tasks.length;
    return Number((Math.max(50, doneRatio * 100)).toFixed(1));
  }

  const consistency = (completed / totalEvaluated) * 100;
  return Number(Math.min(100, Math.max(10, consistency)).toFixed(1));
}

/**
 * Calculates Milestone Progress.
 */
export function calculateMilestoneProgress(tasks: RoadmapTask[]): number {
  if (!tasks || tasks.length === 0) return 0;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const total = tasks.length;
  return Number(((completed / total) * 100).toFixed(1));
}

/**
 * Calculates overall Readiness score.
 */
export function calculateReadiness(
  skills: SkillAssessment[],
  tasks: RoadmapTask[]
): ReadinessBreakdown {
  const skillAlignment = calculateSkillAlignment(skills);
  const projectEvidence = calculateProjectEvidenceScore(skills);
  const learningConsistency = calculateLearningConsistency(tasks);
  const milestoneProgress = calculateMilestoneProgress(tasks);

  let wAlign = 0.40;
  let wProject = 0.25;
  let wConsistency = 0.20;
  let wMilestone = 0.15;

  let totalWeight = wAlign + wProject + wConsistency + wMilestone;
  let weightedSum = 
    wAlign * skillAlignment +
    wProject * projectEvidence +
    wConsistency * learningConsistency +
    wMilestone * milestoneProgress;

  const overallReadiness = totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(1)) : 0;

  return {
    skillAlignment,
    projectEvidence,
    learningConsistency,
    milestoneProgress,
    overallReadiness,
    componentsActive: 4
  };
}

/**
 * Maps rubric total to level with cap rule.
 */
export function mapRubricScoreToLevel(
  totalScore: number,
  hasRepoUrl: boolean,
  supportingProjectsCount: number
): 0 | 1 | 2 | 3 | 4 {
  let level: 0 | 1 | 2 | 3 | 4 = 0;
  if (totalScore >= 85) level = 4;
  else if (totalScore >= 70) level = 3;
  else if (totalScore >= 50) level = 2;
  else if (totalScore >= 25) level = 1;
  else level = 0;

  if (!hasRepoUrl && supportingProjectsCount <= 1 && level > 2) {
    level = 2;
  }

  return level;
}

/**
 * Calculates Career Twin time to role readiness in weeks.
 */
export function calculateCareerTwinWeeks(
  skills: SkillAssessment[],
  weeklyHours: number
): { totalGapHours: number; estimatedWeeks: number; hasWarning: boolean } {
  const hoursPerStepMap: Record<number, number> = {
    1: 20,
    2: 25,
    3: 35,
    4: 40
  };

  let totalGapHours = 0;
  for (const s of skills) {
    const target = s.targetLevel || 3;
    const eff = effectiveLevel(s);
    const gap = Math.max(0, target - eff);
    const stepCost = hoursPerStepMap[target] || 25;
    totalGapHours += gap * stepCost;
  }

  const effectiveWeeklyHours = Math.max(3, Math.min(25, weeklyHours));
  const hasWarning = weeklyHours > 20;

  const rawWeeks = (totalGapHours * 1.25) / (effectiveWeeklyHours * 0.8);
  const estimatedWeeks = Math.max(1, Math.ceil(rawWeeks));

  return {
    totalGapHours,
    estimatedWeeks,
    hasWarning
  };
}

/**
 * Computes weekly hours chart data.
 */
export function computeWeeklyHoursChartData(tasks: RoadmapTask[]): { week: string; hours: number; completedCount: number }[] {
  const weeklyMap: Record<number, { hours: number; completedCount: number }> = {};
  for (let w = 1; w <= 12; w++) {
    weeklyMap[w] = { hours: 0, completedCount: 0 };
  }

  for (const t of tasks) {
    const wk = t.week || 1;
    if (!weeklyMap[wk]) {
      weeklyMap[wk] = { hours: 0, completedCount: 0 };
    }
    weeklyMap[wk].hours += (t.estHours || 5);
    if (t.status === 'completed') {
      weeklyMap[wk].completedCount += 1;
    }
  }

  return Object.entries(weeklyMap).map(([wk, data]) => ({
    week: `W${wk}`,
    hours: data.hours,
    completedCount: data.completedCount
  }));
}

/**
 * Opportunity Tracker computed metrics: days left, urgency tag, skill match %.
 */
export interface EvaluatedOpportunity extends OpportunityItem {
  daysLeft: number;
  urgencyTag: 'Due in 3 days' | 'This week' | 'Later';
  matchPct: number;
}

export function evaluateOpportunities(opportunities: OpportunityItem[], studentSkills: SkillAssessment[]): EvaluatedOpportunity[] {
  const provenSkills = new Set(
    studentSkills.filter(s => (s.evidenceLevel || 0) >= 2 || effectiveLevel(s) >= 2).map(s => s.skillName.toLowerCase())
  );

  const now = new Date();

  const evaluated = opportunities.map(op => {
    const deadlineDate = new Date(op.deadline);
    const diffTime = deadlineDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let urgencyTag: 'Due in 3 days' | 'This week' | 'Later' = 'Later';
    if (daysLeft <= 3) urgencyTag = 'Due in 3 days';
    else if (daysLeft <= 7) urgencyTag = 'This week';

    let matchPct = 50; // default baseline
    if (op.skillsNeeded && op.skillsNeeded.length > 0) {
      const matchedCount = op.skillsNeeded.filter(sk => provenSkills.has(sk.toLowerCase()) || studentSkills.some(s => s.skillName.toLowerCase().includes(sk.toLowerCase()))).length;
      matchPct = Math.round((matchedCount / op.skillsNeeded.length) * 100);
    }

    return {
      ...op,
      daysLeft: Math.max(0, daysLeft),
      urgencyTag,
      matchPct: Math.max(30, Math.min(100, matchPct))
    };
  });

  // Sort by urgency priority (Due in 3 days -> This week -> Later), then matchPct descending
  const urgencyWeight = { 'Due in 3 days': 1, 'This week': 2, 'Later': 3 };

  evaluated.sort((a, b) => {
    const wA = urgencyWeight[a.urgencyTag];
    const wB = urgencyWeight[b.urgencyTag];
    if (wA !== wB) return wA - wB;
    return b.matchPct - a.matchPct;
  });

  return evaluated;
}

/**
 * Career Guardian rebalance logic.
 */
export function rebalanceRoadmap(
  tasks: RoadmapTask[],
  weeklyHours: number
): { updatedTasks: RoadmapTask[]; isBehind: boolean; overdueCount: number; consistency: number; overflowWeeks: number[]; summary: { tasksMoved: number; oldMaxLoad: number; newMaxLoad: number } } {
  const consistency = calculateLearningConsistency(tasks);
  const overdueCount = tasks.filter(t => t.status === 'overdue' || (t.status === 'pending' && t.week < 3)).length;
  const isBehind = overdueCount > 2 || consistency < 60;

  const maxWeeklyHoursCap = Math.max(5, weeklyHours * 0.9);
  const updatedTasks = JSON.parse(JSON.stringify(tasks)) as RoadmapTask[];
  const overflowWeeks: number[] = [];

  let currentLoadMap: Record<number, number> = {};
  for (const t of updatedTasks) {
    currentLoadMap[t.week] = (currentLoadMap[t.week] || 0) + t.estHours;
  }
  let oldMaxLoad = Math.max(...Object.values(currentLoadMap), 0);

  let currentWeek = 1;
  let currentWeekHours = 0;
  let tasksMoved = 0;

  for (const task of updatedTasks) {
    if (task.status === 'completed') {
      continue;
    }

    if (currentWeekHours + task.estHours > maxWeeklyHoursCap && currentWeek < 12) {
      currentWeek++;
      currentWeekHours = 0;
      tasksMoved++;
    }

    if (task.week !== currentWeek) {
      task.week = currentWeek;
      task.dueWeek = currentWeek;
    }
    currentWeekHours += task.estHours;

    if (currentWeek > 12) {
      overflowWeeks.push(currentWeek);
    }
  }

  let newLoadMap: Record<number, number> = {};
  for (const t of updatedTasks) {
    if (t.status !== 'completed') {
      newLoadMap[t.week] = (newLoadMap[t.week] || 0) + t.estHours;
    }
  }
  let newMaxLoad = Math.max(...Object.values(newLoadMap), 0);

  return {
    updatedTasks,
    isBehind,
    overdueCount,
    consistency,
    overflowWeeks: Array.from(new Set(overflowWeeks)),
    summary: {
      tasksMoved,
      oldMaxLoad,
      newMaxLoad: Math.round(newMaxLoad)
    }
  };
}
