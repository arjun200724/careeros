import { describe, it, expect } from 'vitest';
import {
  effectiveLevel,
  calculateSkillAlignment,
  mapRubricScoreToLevel,
  calculateCareerTwinWeeks,
  rebalanceRoadmap
} from './engine';
import { SkillAssessment, RoadmapTask } from '../types';

describe('CareerOS Engine', () => {
  it('calculates effective skill level correctly', () => {
    const assessment: SkillAssessment = {
      skillName: 'TypeScript',
      selfReportedLevel: 4,
      evidenceLevel: 2,
      targetLevel: 4,
      assessedAt: '2026-01-01'
    };
    // 0.35 * 4 + 0.65 * 2 = 1.4 + 1.3 = 2.7
    expect(effectiveLevel(assessment)).toBe(2.7);
  });

  it('maps rubric scores to proficiency levels with capping', () => {
    // Score 90, with repo and multiple projects -> level 4
    expect(mapRubricScoreToLevel(90, true, 3)).toBe(4);

    // Score 90, but NO repo and ONLY 1 project -> capped at level 2
    expect(mapRubricScoreToLevel(90, false, 1)).toBe(2);

    // Score 35 -> level 1
    expect(mapRubricScoreToLevel(35, true, 2)).toBe(1);
  });

  it('calculates career twin weeks correctly', () => {
    const skills: SkillAssessment[] = [
      { skillName: 'React', selfReportedLevel: 2, evidenceLevel: 2, targetLevel: 4, assessedAt: '2026-01-01' },
      { skillName: 'Node.js', selfReportedLevel: 1, evidenceLevel: 1, targetLevel: 3, assessedAt: '2026-01-01' }
    ];
    const result = calculateCareerTwinWeeks(skills, 10);
    expect(result.estimatedWeeks).toBeGreaterThan(0);
    expect(result.totalGapHours).toBeGreaterThan(0);
  });

  it('rebalances roadmap tasks without touching completed tasks', () => {
    const tasks: RoadmapTask[] = [
      { id: '1', roadmapId: 'r1', week: 1, title: 'Task 1', description: 'Desc', skillTag: 'React', estHours: 5, deliverable: 'Code', status: 'completed', dueWeek: 1 },
      { id: '2', roadmapId: 'r1', week: 1, title: 'Task 2', description: 'Desc', skillTag: 'Node', estHours: 15, deliverable: 'Code', status: 'pending', dueWeek: 1 },
      { id: '3', roadmapId: 'r1', week: 1, title: 'Task 3', description: 'Desc', skillTag: 'DB', estHours: 15, deliverable: 'Code', status: 'pending', dueWeek: 1 },
    ];

    const { updatedTasks } = rebalanceRoadmap(tasks, 10);
    // Task 1 (completed) should remain in week 1
    const t1 = updatedTasks.find(t => t.id === '1');
    expect(t1?.week).toBe(1);
    expect(t1?.status).toBe('completed');
  });
});
