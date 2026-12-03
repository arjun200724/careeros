import React, { useState, useEffect } from 'react';
import { StorageState, StorageService, WeeklyActionItemState } from './lib/storage';
import { Sidebar, WorkspaceTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { SettingsModal } from './components/SettingsModal';
import { CommandCenter } from './components/CommandCenter';
import { CareerDiscovery } from './components/CareerDiscovery';
import { SkillXRays } from './components/SkillXRays';
import { RoadmapView } from './components/RoadmapView';
import { ProofResumeView } from './components/ProofResumeView';
import { AIMentorView } from './components/AIMentorView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { SnehaQuizView } from './components/SnehaQuizView';
import { AskCareerOSPanel } from './components/AskCareerOSPanel';
import { UserProfile, RoadmapTask, SkillEvidence, MentorMessage, OpportunityItem } from './types';
import { calculateReadiness, rebalanceRoadmap } from './lib/engine';
import {
  applyTaskStatusChange,
  PAGE_LABELS,
  resolveAllowedJob,
} from './lib/assistant';
import type { ProposedAction } from './lib/assistant';

export default function App() {
  const [state, setState] = useState<StorageState>(() => StorageService.getState());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('command');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [compareRoles, setCompareRoles] = useState<{ jobA: string; jobB: string } | null>(null);
  const [interviewRequest, setInterviewRequest] = useState<{ role: string; nonce: number } | null>(null);
  const [assistantMode, setAssistantMode] = useState<'ai-generated' | 'offline-demo'>('ai-generated');

  useEffect(() => {
    StorageService.saveState(state);
  }, [state]);

  const activePersonaId = state.activePersonaId;
  const currentProfile = state.profiles[activePersonaId];
  const currentTasks = state.tasks[activePersonaId] || [];
  const currentEvidence = state.evidence[activePersonaId] || [];
  const currentMessages = state.mentorMessages[activePersonaId] || [];
  const currentOpportunities = state.opportunities[activePersonaId] || [];
  const currentWeeklyActions = state.weeklyActions[activePersonaId] || [];
  const selectedCareerPathId = state.selectedCareerPathId[activePersonaId] || 'backend-developer';

  const handleSetActivePersonaId = (id: 'aarav' | 'priya' | 'sneha' | 'blank') => {
    setState((prev) => ({ ...prev, activePersonaId: id }));
    setCompareRoles(null);
  };

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    setState((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [activePersonaId]: updatedProfile,
      },
    }));
  };

  const handleUpdateTasks = (updatedTasks: RoadmapTask[]) => {
    setState((prev) => ({
      ...prev,
      tasks: {
        ...prev.tasks,
        [activePersonaId]: updatedTasks,
      },
    }));
  };

  const handleUpdateWeeklyActions = (updatedActions: WeeklyActionItemState[]) => {
    setState((prev) => ({
      ...prev,
      weeklyActions: {
        ...prev.weeklyActions,
        [activePersonaId]: updatedActions,
      },
    }));
  };

  const handleAddEvidence = (newEv: SkillEvidence) => {
    setState((prev) => ({
      ...prev,
      evidence: {
        ...prev.evidence,
        [activePersonaId]: [newEv, ...(prev.evidence[activePersonaId] || [])],
      },
    }));
  };

  const handleAddOpportunity = (op: OpportunityItem) => {
    setState((prev) => ({
      ...prev,
      opportunities: {
        ...prev.opportunities,
        [activePersonaId]: [op, ...(prev.opportunities[activePersonaId] || [])],
      },
    }));
  };

  const handleAddMessage = (newMsg: MentorMessage) => {
    setState((prev) => ({
      ...prev,
      mentorMessages: {
        ...prev.mentorMessages,
        [activePersonaId]: [...(prev.mentorMessages[activePersonaId] || []), newMsg],
      },
    }));
  };

  const handleClearMessages = () => {
    setState((prev) => ({
      ...prev,
      mentorMessages: {
        ...prev.mentorMessages,
        [activePersonaId]: [],
      },
    }));
  };

  const handleSelectCareerPath = (id: string) => {
    setState((prev) => ({
      ...prev,
      pendingAgentUpdate: {
        type: 'career_path',
        payload: id,
        description: `AI Agent suggests changing target job to ${id}. Do you want to confirm this change?`,
      },
    }));
  };

  const handleApplyTargetJobDirect = (jobId: string, jobTitle: string) => {
    setState((prev) => ({
      ...prev,
      selectedCareerPathId: {
        ...prev.selectedCareerPathId,
        [activePersonaId]: jobId,
      },
      profiles: {
        ...prev.profiles,
        [activePersonaId]: {
          ...prev.profiles[activePersonaId],
          desiredRole: jobTitle,
        },
      },
    }));
  };

  const handleConfirmAgentUpdate = (confirm: boolean) => {
    if (confirm && state.pendingAgentUpdate) {
      const pathId = state.pendingAgentUpdate.payload;
      const resolved = resolveAllowedJob(pathId);
      setState((prev) => ({
        ...prev,
        selectedCareerPathId: {
          ...prev.selectedCareerPathId,
          [activePersonaId]: resolved ? resolved.id : pathId,
        },
        profiles: resolved
          ? {
              ...prev.profiles,
              [activePersonaId]: {
                ...prev.profiles[activePersonaId],
                desiredRole: resolved.title,
              },
            }
          : prev.profiles,
        pendingAgentUpdate: null,
      }));
    } else {
      setState((prev) => ({ ...prev, pendingAgentUpdate: null }));
    }
  };

  const handleExecuteAssistantAction = (action: ProposedAction): string => {
    switch (action.name) {
      case 'navigate': {
        setActiveTab(action.args.page);
        return `Opened ${PAGE_LABELS[action.args.page]}.`;
      }

      case 'complete_task': {
        const result = applyTaskStatusChange(
          currentTasks,
          currentProfile,
          action.args.taskId,
          'completed'
        );
        if (!result.updatedTask) {
          return 'Could not find that task in your plan.';
        }
        handleUpdateTasks(result.updatedTasks);
        return `Done. Marked "${result.updatedTask.title}" as completed. Your Job Ready Score is now ${result.newReadinessScore}%.`;
      }

      case 'reopen_task': {
        const result = applyTaskStatusChange(
          currentTasks,
          currentProfile,
          action.args.taskId,
          'pending'
        );
        if (!result.updatedTask) {
          return 'Could not find that task in your plan.';
        }
        handleUpdateTasks(result.updatedTasks);
        return `Done. Reopened "${result.updatedTask.title}". Your Job Ready Score is now ${result.newReadinessScore}%.`;
      }

      case 'adjust_plan': {
        const res = rebalanceRoadmap(currentTasks, currentProfile.weeklyHours);
        handleUpdateTasks(res.updatedTasks);
        const updatedReadiness = calculateReadiness(currentProfile.skills, res.updatedTasks);
        return `Done. Adjusted your plan (${res.summary.tasksMoved} tasks moved; max weekly load is now ${res.summary.newMaxLoad}h). Your Job Ready Score is ${updatedReadiness.overallReadiness}%.`;
      }

      case 'add_opportunity': {
        const newOp: OpportunityItem = {
          id: `op-${Date.now()}`,
          name: action.args.name,
          type: action.args.type,
          deadline: action.args.deadline,
          eligibility: 'Check the official site for eligibility rules.',
          skillsNeeded: action.args.skills,
          link: action.args.link || '',
        };
        handleAddOpportunity(newOp);
        return `Done. Added "${newOp.name}" to Opportunities.`;
      }

      case 'set_weekly_hours': {
        const updatedProfile = { ...currentProfile, weeklyHours: action.args.hours };
        handleUpdateProfile(updatedProfile);
        return `Done. Your weekly study time is now ${action.args.hours} hours/week.`;
      }

      case 'set_target_job': {
        const resolved = resolveAllowedJob(action.args.jobId);
        if (!resolved) {
          return 'That job is not in the supported job list.';
        }
        handleApplyTargetJobDirect(resolved.id, resolved.title);
        const readiness = calculateReadiness(currentProfile.skills, currentTasks);
        return `Done. Your target job is now ${resolved.title}. Your Job Ready Score is ${readiness.overallReadiness}%.`;
      }

      case 'start_interview_practice': {
        setActiveTab('mentor');
        setInterviewRequest({ role: action.args.role, nonce: Date.now() });
        return `Opened AI Coach and started practice interview mode for ${action.args.role}.`;
      }

      case 'open_compare': {
        setCompareRoles({ jobA: action.args.jobA, jobB: action.args.jobB });
        setActiveTab('xray');
        return `Opened My Skills & Compare with ${action.args.jobA} vs ${action.args.jobB}.`;
      }
    }
  };

  const handleResetData = () => {
    const fresh = StorageService.resetData();
    setState(fresh);
  };

  return (
    <div className="min-h-screen bg-[#EAF2F5] font-sans text-[#101B2D] flex">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePersonaId={activePersonaId}
          setActivePersonaId={handleSetActivePersonaId}
          profiles={state.profiles}
          onToggleMobile={() => setIsMobileOpen(!isMobileOpen)}
          onResetData={handleResetData}
        />

        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto pb-16">
            {activeTab === 'command' && (
              <CommandCenter
                profile={currentProfile}
                tasks={currentTasks}
                evidenceList={currentEvidence}
                opportunities={currentOpportunities}
                weeklyActions={currentWeeklyActions}
                onUpdateTasks={handleUpdateTasks}
                onUpdateWeeklyActions={handleUpdateWeeklyActions}
                onNavigate={setActiveTab}
                pendingAgentUpdate={state.pendingAgentUpdate}
                onConfirmAgentUpdate={handleConfirmAgentUpdate}
              />
            )}
            {activeTab === 'discovery' &&
              (activePersonaId === 'sneha' ? (
                <SnehaQuizView
                  profile={currentProfile}
                  onUpdateProfile={handleUpdateProfile}
                />
              ) : (
                <CareerDiscovery
                  profile={currentProfile}
                  onUpdateProfile={handleUpdateProfile}
                  selectedCareerPathId={selectedCareerPathId}
                  onSelectCareerPath={handleSelectCareerPath}
                />
              ))}
            {activeTab === 'xray' && (
              <SkillXRays
                profile={currentProfile}
                onUpdateProfile={handleUpdateProfile}
                selectedCareerPathId={selectedCareerPathId}
                onSelectCareerPath={handleSelectCareerPath}
                compareRoles={compareRoles}
              />
            )}
            {activeTab === 'roadmap' && (
              <RoadmapView
                tasks={currentTasks}
                profile={currentProfile}
                onUpdateTasks={handleUpdateTasks}
              />
            )}
            {activeTab === 'opportunities' && (
              <OpportunitiesView
                opportunities={currentOpportunities}
                profile={currentProfile}
                onAddOpportunity={handleAddOpportunity}
              />
            )}
            {activeTab === 'proof' && (
              <ProofResumeView
                evidenceList={currentEvidence}
                onAddEvidence={handleAddEvidence}
                profile={currentProfile}
              />
            )}
            {activeTab === 'mentor' && (
              <AIMentorView
                messages={currentMessages}
                onAddMessage={handleAddMessage}
                onClearMessages={handleClearMessages}
                profile={currentProfile}
                tasks={currentTasks}
                interviewRequest={interviewRequest}
                assistantMode={assistantMode}
                onAssistantModeChange={setAssistantMode}
              />
            )}
          </div>
        </main>
      </div>

      {/* Global Ask CareerOS Assistant Panel (stays open across page changes) */}
      <AskCareerOSPanel
        activeTab={activeTab}
        profile={currentProfile}
        tasks={currentTasks}
        opportunities={currentOpportunities}
        weeklyActions={currentWeeklyActions}
        messages={currentMessages}
        onAddMessage={handleAddMessage}
        onClearMessages={handleClearMessages}
        onExecuteAction={handleExecuteAssistantAction}
        assistantMode={assistantMode}
        onAssistantModeChange={setAssistantMode}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onResetData={handleResetData}
      />
    </div>
  );
}
