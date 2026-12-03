import React, { useState } from 'react';
import { UserProfile, RoadmapTask, SkillEvidence, OpportunityItem } from '../types';
import { calculateReadiness, rebalanceRoadmap, computeWeeklyHoursChartData, evaluateOpportunities } from '../lib/engine';
import { 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  Sparkles,
  Check,
  X,
  Play
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { WeeklyActionItemState } from '../lib/storage';

interface CommandCenterProps {
  profile: UserProfile;
  tasks: RoadmapTask[];
  evidenceList: SkillEvidence[];
  opportunities: OpportunityItem[];
  weeklyActions: WeeklyActionItemState[];
  onUpdateTasks: (tasks: RoadmapTask[]) => void;
  onUpdateWeeklyActions: (actions: WeeklyActionItemState[]) => void;
  onNavigate: (tab: any) => void;
  pendingAgentUpdate?: { type: string; payload: any; description: string } | null;
  onConfirmAgentUpdate?: (confirm: boolean) => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  profile,
  tasks,
  evidenceList,
  opportunities,
  weeklyActions,
  onUpdateTasks,
  onUpdateWeeklyActions,
  onNavigate,
  pendingAgentUpdate,
  onConfirmAgentUpdate
}) => {
  const [showFormulaInfo, setShowFormulaInfo] = useState(false);
  const [rebalanceSummary, setRebalanceSummary] = useState<{ tasksMoved: number; oldMaxLoad: number; newMaxLoad: number } | null>(null);

  const readiness = calculateReadiness(profile.skills, tasks);
  const guardianResult = rebalanceRoadmap(tasks, profile.weeklyHours);
  const { isBehind, overdueCount, consistency, overflowWeeks, updatedTasks } = guardianResult;

  const handleRecalibrate = () => {
    onUpdateTasks(updatedTasks);
    setRebalanceSummary(guardianResult.summary);
    setTimeout(() => setRebalanceSummary(null), 8000);
  };

  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const totalTasks = tasks.length;
  const completionPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const sortedTasks = [...tasks].sort((a, b) => a.week - b.week);
  const nextTask = sortedTasks.find(t => t.status !== 'completed');
  const weeklyChartData = computeWeeklyHoursChartData(tasks);

  // Weekly Action Plan actions handler
  const handleActionStatus = (id: string, newStatus: 'accepted' | 'skipped' | 'done') => {
    const updated = weeklyActions.map(act => {
      if (act.id === id) {
        if (newStatus === 'skipped') {
          // Roll to next week
          return { ...act, status: 'skipped' as const };
        }
        return { ...act, status: newStatus };
      }
      return act;
    });
    onUpdateWeeklyActions(updated);
  };

  return (
    <div className="space-y-6">
      {/* Agent Confirmation Banner (Student in Control) */}
      {pendingAgentUpdate && (
        <div className="bg-indigo-50 border border-indigo-200 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-indigo-900">Personal AI Career Agent Suggestion</h4>
              <p className="text-xs text-indigo-700 mt-0.5">{pendingAgentUpdate.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onConfirmAgentUpdate && onConfirmAgentUpdate(false)}
              className="px-3.5 py-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 text-xs font-bold rounded-xl"
            >
              Decline
            </button>
            <button
              onClick={() => onConfirmAgentUpdate && onConfirmAgentUpdate(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Confirm Change
            </button>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#101B2D] to-[#173B4A] rounded-2xl p-6 lg:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-[#19B8A5]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#19B8A5]/20 text-[#19B8A5] border border-[#19B8A5]/30 text-xs font-bold mb-4">
            <Sparkles className="w-3.5 h-3.5" /> AI-Powered Career OS Agent
          </span>
          <h2 className="text-2xl lg:text-3xl font-extrabold font-manrope tracking-tight mb-2">
            Welcome back, {profile.preferredName}!
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed mb-6">
            From career confusion to career clarity. Your personal AI agent coordinates your roadmap, proven projects, and weekly action plan.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('roadmap')}
              className="px-4 py-2.5 bg-[#19B8A5] text-[#101B2D] font-bold text-sm rounded-xl hover:bg-[#159e8f] transition-all shadow-md shadow-[#19B8A5]/20 flex items-center gap-2"
            >
              <span>View My Plan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('opportunities')}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm rounded-xl transition-all border border-white/20 flex items-center gap-2"
            >
              <span>Explore Opportunities</span>
            </button>
          </div>
        </div>
      </div>

      {/* Career Guardian Alert Banner */}
      <div className={`border rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs ${
        isBehind ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'
      }`}>
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-xl shrink-0 ${isBehind ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h4 className={`text-sm font-bold ${isBehind ? 'text-amber-900' : 'text-emerald-900'}`}>
              {isBehind ? 'You are falling behind' : 'You are on track'}
            </h4>
            <p className={`text-xs mt-0.5 ${isBehind ? 'text-amber-700' : 'text-emerald-700'}`}>
              You missed <strong className="font-bold">{overdueCount}</strong> tasks. You finished <strong className="font-bold">{completionPct}%</strong> of your plan.
            </p>
          </div>
        </div>
        <button
          onClick={handleRecalibrate}
          className={`px-4 py-2 text-xs font-bold rounded-xl shadow-xs transition-all shrink-0 ${
            isBehind ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-emerald-700 hover:bg-emerald-800 text-white'
          }`}
        >
          Fix my plan
        </button>
      </div>

      {rebalanceSummary && (
        <div className="bg-[#19B8A5]/15 border border-[#19B8A5]/30 text-[#173B4A] px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#19B8A5]" />
          <span>
            Plan Fixed: Moved {rebalanceSummary.tasksMoved} tasks. Peak hours reduced from {rebalanceSummary.oldMaxLoad}h to {rebalanceSummary.newMaxLoad}h.
          </span>
        </div>
      )}

      {/* NEW SECTION: Weekly Action Plan */}
      <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold font-manrope text-[#101B2D] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#19B8A5]" /> Weekly Action Plan (Agent Generated)
            </h3>
            <p className="text-xs text-slate-500">Your personalized weekly checklist built from roadmap tasks, project steps, and urgent opportunities.</p>
          </div>
          <span className="text-xs font-bold bg-[#EAF2F5] text-[#173B4A] px-3 py-1 rounded-full border">
            Last Week: 3 tasks completed
          </span>
        </div>

        <div className="space-y-3">
          {weeklyActions.map((act) => (
            <div key={act.id} className="bg-[#EAF2F5] p-4 rounded-xl border border-[#D5E3E8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#101B2D] text-[#19B8A5] font-bold text-[10px] uppercase">
                    {act.type}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">Due: {act.dueDate}</span>
                </div>
                <h4 className="text-sm font-bold text-[#101B2D]">{act.title}</h4>
                <p className="text-xs text-slate-600">{act.description}</p>
                <p className="text-[11px] text-[#173B4A] italic">AI Agent note: Why this matters now for your career clarity.</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {act.status === 'active' && (
                  <>
                    <button
                      onClick={() => handleActionStatus(act.id, 'accepted')}
                      className="px-3 py-1.5 bg-[#19B8A5] text-[#101B2D] font-bold text-xs rounded-lg hover:bg-[#159e8f]"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleActionStatus(act.id, 'skipped')}
                      className="px-3 py-1.5 bg-white text-slate-600 border border-slate-300 font-bold text-xs rounded-lg hover:bg-slate-50"
                    >
                      Skip
                    </button>
                    <button
                      onClick={() => handleActionStatus(act.id, 'done')}
                      className="px-3 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-lg hover:bg-emerald-700 flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Done
                    </button>
                  </>
                )}
                {act.status === 'accepted' && <span className="text-xs font-bold text-[#19B8A5] px-3 py-1 bg-white rounded-lg border">Accepted</span>}
                {act.status === 'skipped' && <span className="text-xs font-bold text-amber-700 px-3 py-1 bg-amber-50 rounded-lg border border-amber-200">Rolled to Next Week</span>}
                {act.status === 'done' && <span className="text-xs font-bold text-emerald-700 px-3 py-1 bg-emerald-50 rounded-lg border border-emerald-200">Completed</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grid Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Job Ready Score Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold font-manrope text-[#101B2D]">Job Ready Score</h3>
              <button
                onClick={() => setShowFormulaInfo(!showFormulaInfo)}
                className="text-xs text-[#173B4A] font-semibold underline hover:text-[#19B8A5]"
              >
                How scores are worked out
              </button>
            </div>

            <div className="flex items-center justify-center my-6">
              <div className="relative w-36 h-36 rounded-full bg-[#EAF2F5] flex items-center justify-center border-8 border-[#19B8A5]">
                <div className="text-center">
                  <span className="text-3xl font-extrabold font-manrope text-[#101B2D]">
                    {readiness.overallReadiness}%
                  </span>
                  <span className="block text-[11px] font-bold text-slate-500 uppercase">Ready</span>
                </div>
              </div>
            </div>

            {showFormulaInfo && (
              <div className="bg-[#EAF2F5] p-3 rounded-xl text-[11px] text-slate-600 space-y-1 mb-4 border border-[#D5E3E8]">
                <p className="font-bold text-[#101B2D]">Score formula:</p>
                <p>40% Skills + 25% Projects + 20% Consistency + 15% Milestones</p>
                <p className="text-slate-500 italic mt-1">This score is only a guide. It does not predict getting a job.</p>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Skill Match</span>
                <span className="font-bold text-[#101B2D]">{readiness.skillAlignment}%</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Project Proof</span>
                <span className="font-bold text-[#101B2D]">{readiness.projectEvidence}%</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Consistency</span>
                <span className="font-bold text-[#101B2D]">{readiness.learningConsistency}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* What to do next */}
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold font-manrope text-[#101B2D]">What to do next</h3>
              <span className="px-2 py-0.5 bg-[#EAF2F5] text-[#173B4A] rounded-full text-[11px] font-bold">
                {completionPct}% Done
              </span>
            </div>

            {nextTask ? (
              <div className="bg-[#EAF2F5] rounded-xl p-4 border border-[#D5E3E8] space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#19B8A5] bg-[#101B2D] px-2 py-0.5 rounded">
                    Week {nextTask.week}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {nextTask.estHours} hrs
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#101B2D]">{nextTask.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{nextTask.description}</p>
                <div className="text-[11px] font-semibold text-[#173B4A] bg-white px-2.5 py-1.5 rounded-lg border border-[#D5E3E8]">
                  What you will make: <span className="text-slate-700">{nextTask.deliverable}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">All tasks completed! Great work.</p>
            )}
          </div>

          <button
            onClick={() => onNavigate('roadmap')}
            className="w-full py-2.5 bg-[#101B2D] hover:bg-[#173B4A] text-white text-xs font-bold rounded-xl transition-all shadow-xs"
          >
            View My Plan
          </button>
        </div>

        {/* Study hours each week */}
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold font-manrope text-[#101B2D]">Study hours each week</h3>
              <span className="text-xs font-bold text-[#19B8A5]">{profile.weeklyHours}h / wk target</span>
            </div>

            <div className="h-40 my-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData}>
                  <XAxis dataKey="week" stroke="#888888" fontSize={10} />
                  <YAxis stroke="#888888" fontSize={11} />
                  <Tooltip wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="hours" fill="#173B4A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="text-xs text-slate-600 space-y-1.5 mt-2">
              <div className="flex items-center justify-between">
                <span>AI-evaluated submissions:</span>
                <span className="font-bold text-[#101B2D]">{evidenceList.length} items</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Completed Tasks:</span>
                <span className="font-bold text-[#101B2D]">{completedCount} / {totalTasks}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('proof')}
            className="w-full py-2.5 bg-[#EAF2F5] hover:bg-[#d8e7ed] text-[#101B2D] text-xs font-bold rounded-xl transition-all border border-[#D5E3E8]"
          >
            My Projects
          </button>
        </div>
      </div>
    </div>
  );
};
