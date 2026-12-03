import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Loader2,
  Trash2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Bot,
  User,
} from 'lucide-react';
import type {
  MentorMessage,
  OpportunityItem,
  RoadmapTask,
  UserProfile,
} from '../types';
import type { WeeklyActionItemState } from '../lib/storage';
import type { WorkspaceTab } from './Sidebar';
import {
  buildAssistantContext,
  getStarterChipsForPage,
  validateProposedAction,
  MAX_ASSISTANT_MESSAGE_LENGTH,
  MAX_ASSISTANT_HISTORY_TURNS,
  PAGE_LABELS,
} from '../lib/assistant';
import type { ProposedAction } from '../lib/assistant';

export interface PendingConfirmAction {
  id: string;
  action: ProposedAction;
  summary: string;
}

interface AskCareerOSPanelProps {
  activeTab: WorkspaceTab;
  profile: UserProfile;
  tasks: RoadmapTask[];
  opportunities: OpportunityItem[];
  weeklyActions: WeeklyActionItemState[];
  messages: MentorMessage[];
  onAddMessage: (msg: MentorMessage) => void;
  onClearMessages: () => void;
  onExecuteAction: (action: ProposedAction) => string;
  assistantMode: 'ai-generated' | 'offline-demo';
  onAssistantModeChange: (mode: 'ai-generated' | 'offline-demo') => void;
}

export const AskCareerOSPanel: React.FC<AskCareerOSPanelProps> = ({
  activeTab,
  profile,
  tasks,
  opportunities,
  weeklyActions,
  messages,
  onAddMessage,
  onClearMessages,
  onExecuteAction,
  assistantMode,
  onAssistantModeChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingActions, setPendingActions] = useState<PendingConfirmAction[]>([]);

  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  const context = buildAssistantContext({
    activeTab,
    profile,
    tasks,
    opportunities,
    weeklyActions,
  });

  const topGapSkill = context.topSkillGaps[0]?.skill;
  const starterChips = getStarterChipsForPage(activeTab, profile, topGapSkill);

  // Move focus into panel when opened, return to trigger button when closed
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => clearTimeout(timer);
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerButtonRef.current?.focus();
    }
  }, [isOpen]);

  // Close panel on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Clear pending confirmation cards if persona changes so old IDs never linger
  useEffect(() => {
    setPendingActions([]);
    setErrorMsg(null);
  }, [profile.personaId]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, pendingActions, isLoading, isOpen]);

  const appendAssistantMessage = (
    content: string,
    mode: 'ai-generated' | 'offline-demo' = assistantMode
  ) => {
    onAddMessage({
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sessionId: `session-${profile.personaId}`,
      role: 'assistant',
      content,
      timestamp: new Date().toISOString(),
      mode,
    });
  };

  const handleConfirmAction = (pending: PendingConfirmAction) => {
    const validation = validateProposedAction(pending.action, { tasks, profile });
    setPendingActions((prev) => prev.filter((item) => item.id !== pending.id));

    if (!validation.valid) {
      appendAssistantMessage(`Could not run that action: ${validation.reason}`);
      return;
    }

    const resultMessage = onExecuteAction(validation.action);
    appendAssistantMessage(resultMessage);
  };

  const handleCancelAction = (pending: PendingConfirmAction) => {
    setPendingActions((prev) => prev.filter((item) => item.id !== pending.id));
    appendAssistantMessage('Cancelled. No changes were made.');
  };

  const handleSend = async (textOverride?: string) => {
    const rawText = (textOverride !== undefined ? textOverride : input).trim();
    if (!rawText || isLoading) return;

    if (rawText.length > MAX_ASSISTANT_MESSAGE_LENGTH) {
      setErrorMsg(`Please keep your message under ${MAX_ASSISTANT_MESSAGE_LENGTH} characters.`);
      return;
    }

    const userMsg: MentorMessage = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sessionId: `session-${profile.personaId}`,
      role: 'user',
      content: rawText,
      timestamp: new Date().toISOString(),
    };

    onAddMessage(userMsg);
    if (textOverride === undefined) setInput('');
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const recentMessages = [...messages, userMsg]
        .slice(-(MAX_ASSISTANT_HISTORY_TURNS * 2))
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, MAX_ASSISTANT_MESSAGE_LENGTH),
        }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: recentMessages,
          context,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Assistant service returned an unexpected response.');
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach Ask CareerOS right now.');
      }

      const responseMode: 'ai-generated' | 'offline-demo' =
        data.mode === 'offline-demo' ? 'offline-demo' : 'ai-generated';
      onAssistantModeChange(responseMode);

      const replyText =
        typeof data.reply === 'string' && data.reply.trim()
          ? data.reply.trim()
          : 'I checked your CareerOS data. What would you like to do next?';

      appendAssistantMessage(replyText, responseMode);

      const rawActions = Array.isArray(data.proposedActions) ? data.proposedActions : [];
      const newPending: PendingConfirmAction[] = [];

      for (const rawAction of rawActions) {
        const validation = validateProposedAction(rawAction, { tasks, profile });
        if (!validation.valid) {
          continue;
        }
        if (validation.needsConfirm) {
          newPending.push({
            id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            action: validation.action,
            summary: validation.summary,
          });
        } else {
          const resultMessage = onExecuteAction(validation.action);
          if (resultMessage) {
            appendAssistantMessage(resultMessage, responseMode);
          }
        }
      }

      if (newPending.length > 0) {
        setPendingActions((prev) => [...prev, ...newPending]);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ask CareerOS could not respond. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating bottom-right trigger button */}
      {!isOpen && (
        <button
          ref={triggerButtonRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Ask CareerOS assistant"
          aria-expanded={isOpen}
          aria-controls="ask-careeros-panel"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#101B2D] hover:bg-[#173B4A] text-white font-bold text-sm shadow-xl border border-[#19B8A5]/50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19B8A5] focus-visible:ring-offset-2"
        >
          <span className="w-7 h-7 rounded-xl bg-[#19B8A5] text-[#101B2D] flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </span>
          <span>Ask CareerOS</span>
        </button>
      )}

      {/* Right-side assistant drawer (380px on desktop, full-screen on mobile) */}
      {isOpen && (
        <aside
          id="ask-careeros-panel"
          role="dialog"
          aria-modal="false"
          aria-label="Ask CareerOS assistant"
          className="fixed inset-y-0 right-0 z-50 w-full sm:w-[380px] bg-white border-l border-[#D5E3E8] shadow-2xl flex flex-col"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#101B2D] text-white flex items-center justify-between gap-2 border-b border-[#173B4A]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#19B8A5] text-[#101B2D] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold font-manrope truncate">Ask CareerOS</h2>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${
                      assistantMode === 'offline-demo'
                        ? 'bg-amber-400/20 text-amber-200 border-amber-300/40'
                        : 'bg-[#19B8A5]/20 text-[#19B8A5] border-[#19B8A5]/40'
                    }`}
                  >
                    {assistantMode === 'offline-demo' ? 'Offline demo' : 'Live AI'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate">
                  On {PAGE_LABELS[activeTab]} · Score {context.readiness.overall}%
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClearMessages();
                  setPendingActions([]);
                  setErrorMsg(null);
                }}
                aria-label="Clear chat"
                title="Clear chat"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#173B4A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19B8A5]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Ask CareerOS panel"
                title="Close (Esc)"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#173B4A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19B8A5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Context-aware starter chips */}
          <div className="px-4 py-2.5 bg-[#EAF2F5] border-b border-[#D5E3E8]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Quick ideas for {PAGE_LABELS[activeTab]}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {starterChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSend(chip)}
                  className="text-[11px] font-semibold bg-white text-[#173B4A] px-2.5 py-1.5 rounded-lg border border-[#D5E3E8] hover:border-[#19B8A5] hover:bg-[#f7fbfc] disabled:opacity-50 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19B8A5]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Shared Message List */}
          <div
            role="log"
            aria-live="polite"
            aria-label="Conversation history"
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-white"
          >
            {messages.length === 0 && (
              <div className="bg-[#EAF2F5] border border-[#D5E3E8] rounded-xl p-3.5 text-xs text-slate-700 leading-relaxed">
                Ask me about your Job Ready Score, next task, skill gaps, or opportunities. I can also help update your plan after you confirm.
              </div>
            )}

            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isUser ? 'bg-[#101B2D] text-white' : 'bg-[#19B8A5] text-[#101B2D]'
                    }`}
                  >
                    {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>
                  <div
                    className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-[#101B2D] text-white rounded-tr-xs'
                        : 'bg-[#EAF2F5] text-[#101B2D] border border-[#D5E3E8] rounded-tl-xs'
                    }`}
                  >
                    {!isUser && m.mode && (
                      <span className="inline-block mb-1 px-1.5 py-0.5 rounded bg-white text-[10px] font-bold text-[#173B4A] border border-[#D5E3E8]">
                        {m.mode === 'offline-demo' ? 'Offline demo' : 'Live AI'}
                      </span>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  </div>
                </div>
              );
            })}

            {/* Pending confirmation cards for state-changing actions */}
            {pendingActions.map((pending) => (
              <div
                key={pending.id}
                role="region"
                aria-label="Confirm action"
                className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2.5 shadow-xs"
              >
                <p className="text-xs font-extrabold text-[#101B2D]">Do this?</p>
                <p className="text-xs text-slate-700 leading-relaxed">{pending.summary}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmAction(pending)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#19B8A5] hover:bg-[#159e8f] text-[#101B2D] font-bold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#101B2D]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancelAction(pending)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19B8A5]"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-600 bg-[#EAF2F5] border border-[#D5E3E8] rounded-xl px-3 py-2.5">
                <Loader2 className="w-4 h-4 animate-spin text-[#19B8A5]" />
                <span>Checking your CareerOS data...</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2.5 text-xs font-semibold"
              >
                {errorMsg}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3.5 border-t border-[#D5E3E8] bg-white space-y-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="ask-careeros-input" className="sr-only">
                Message Ask CareerOS
              </label>
              <input
                id="ask-careeros-input"
                ref={inputRef}
                type="text"
                value={input}
                maxLength={MAX_ASSISTANT_MESSAGE_LENGTH}
                disabled={isLoading}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your score, tasks, or plan..."
                className="flex-1 px-3.5 py-2.5 border border-[#D5E3E8] rounded-xl text-xs text-[#101B2D] focus:outline-none focus:ring-2 focus:ring-[#19B8A5] disabled:bg-slate-50"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="px-3.5 py-2.5 rounded-xl bg-[#19B8A5] hover:bg-[#159e8f] text-[#101B2D] font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#101B2D]"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <button
                type="button"
                onClick={() => {
                  onClearMessages();
                  setPendingActions([]);
                  setErrorMsg(null);
                }}
                className="font-semibold text-slate-600 hover:text-[#101B2D] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19B8A5] rounded"
              >
                Clear chat
              </button>
              <span>
                {input.length}/{MAX_ASSISTANT_MESSAGE_LENGTH}
              </span>
            </div>
          </div>
        </aside>
      )}
    </>
  );
};
