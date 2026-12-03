import React, { useState } from 'react';
import { RoadmapTask, UserProfile } from '../types';
import { rebalanceRoadmap } from '../lib/engine';
import { CheckCircle2, Circle, Clock, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

interface RoadmapViewProps {
  tasks: RoadmapTask[];
  profile: UserProfile;
  onUpdateTasks: (tasks: RoadmapTask[]) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  tasks,
  profile,
  onUpdateTasks
}) => {
  const [activePhase, setActivePhase] = useState<'all' | 'phase1' | 'phase2' | 'phase3'>('all');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleToggleTask = (taskId: string) => {
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        const nextStatus = t.status === 'completed' ? 'pending' : 'completed';
        if (nextStatus === 'completed') {
          confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
        }
        return {
          ...t,
          status: nextStatus as ('completed' | 'pending' | 'in_progress' | 'overdue'),
          completedAt: nextStatus === 'completed' ? '25 Oct 2026' : undefined
        };
      }
      return t;
    });
    onUpdateTasks(updated);
  };

  const handleRebalance = () => {
    const { updatedTasks } = rebalanceRoadmap(tasks, profile.weeklyHours);
    onUpdateTasks(updatedTasks);
    setSuccessMsg('Your plan was adjusted to fit your weekly hours!');
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const filteredTasks = tasks.filter(t => {
    if (activePhase === 'phase1') return t.week <= 4;
    if (activePhase === 'phase2') return t.week >= 5 && t.week <= 8;
    if (activePhase === 'phase3') return t.week >= 9 && t.week <= 12;
    return true;
  });

  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#D5E3E8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold font-manrope text-[#101B2D]">12-Week Learning Plan</h2>
          <p className="text-xs text-slate-500">Learn basics, build projects, and get interview ready step by step.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-xs font-bold text-[#101B2D] block">{completionPct}% Complete</span>
            <span className="text-[11px] text-slate-500">{completedCount} of {tasks.length} tasks done</span>
          </div>
          <button
            onClick={handleRebalance}
            className="px-4 py-2 bg-[#101B2D] hover:bg-[#173B4A] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Adjust my plan</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-[#19B8A5]/15 border border-[#19B8A5]/30 text-[#173B4A] px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#19B8A5]" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Phase Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setActivePhase('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activePhase === 'all' ? 'bg-[#19B8A5] text-[#101B2D] shadow-xs' : 'bg-white text-slate-600 border border-[#D5E3E8]'
          }`}
        >
          All 12 Weeks
        </button>
        <button
          onClick={() => setActivePhase('phase1')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activePhase === 'phase1' ? 'bg-[#19B8A5] text-[#101B2D] shadow-xs' : 'bg-white text-slate-600 border border-[#D5E3E8]'
          }`}
        >
          Learn Basics (W1-4)
        </button>
        <button
          onClick={() => setActivePhase('phase2')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activePhase === 'phase2' ? 'bg-[#19B8A5] text-[#101B2D] shadow-xs' : 'bg-white text-slate-600 border border-[#D5E3E8]'
          }`}
        >
          Build Projects (W5-8)
        </button>
        <button
          onClick={() => setActivePhase('phase3')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activePhase === 'phase3' ? 'bg-[#19B8A5] text-[#101B2D] shadow-xs' : 'bg-white text-slate-600 border border-[#D5E3E8]'
          }`}
        >
          Get Interview Ready (W9-12)
        </button>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {filteredTasks.map((task) => {
          const isCompleted = task.status === 'completed';
          return (
            <div
              key={task.id}
              onClick={() => handleToggleTask(task.id)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 ${
                isCompleted 
                  ? 'bg-slate-50 border-slate-200 opacity-80' 
                  : 'bg-white border-[#D5E3E8] shadow-xs hover:border-[#19B8A5]'
              }`}
            >
              <button 
                type="button"
                className="mt-1 text-[#19B8A5] focus:outline-none"
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-6 h-6 text-[#19B8A5] fill-[#19B8A5]/20" />
                ) : (
                  <Circle className="w-6 h-6 text-slate-300" />
                )}
              </button>

              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-[#101B2D] text-[#19B8A5] font-bold text-[11px]">
                      Week {task.week}
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-[#EAF2F5] text-[#173B4A] font-bold text-[11px]">
                      {task.skillTag}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {task.estHours} hrs
                  </span>
                </div>

                <h3 className={`text-base font-bold font-manrope ${isCompleted ? 'line-through text-slate-500' : 'text-[#101B2D]'}`}>
                  {task.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{task.description}</p>

                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#173B4A] bg-[#EAF2F5] px-2.5 py-1 rounded-lg border border-[#D5E3E8]">
                    What you will make: <span className="text-slate-700">{task.deliverable}</span>
                  </span>
                  <span className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded ${
                    isCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {task.status}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
