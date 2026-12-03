import React, { useState, useRef, useEffect } from 'react';
import { MentorMessage, UserProfile, RoadmapTask } from '../types';
import { calculateReadiness } from '../lib/engine';
import { Send, Sparkles, Loader2, Bot, User, Trash2 } from 'lucide-react';
import { MAX_ASSISTANT_MESSAGE_LENGTH } from '../lib/assistant';

interface AIMentorViewProps {
  messages: MentorMessage[];
  onAddMessage: (msg: MentorMessage) => void;
  onClearMessages: () => void;
  profile: UserProfile;
  tasks: RoadmapTask[];
  interviewRequest?: { role: string; nonce: number } | null;
  assistantMode: 'ai-generated' | 'offline-demo';
  onAssistantModeChange: (mode: 'ai-generated' | 'offline-demo') => void;
}

export const AIMentorView: React.FC<AIMentorViewProps> = ({
  messages,
  onAddMessage,
  onClearMessages,
  profile,
  tasks,
  interviewRequest,
  assistantMode,
  onAssistantModeChange,
}) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [interviewMode, setInterviewMode] = useState(false);
  const [interviewRole, setInterviewRole] = useState(profile.desiredRole);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [interviewScorecard, setInterviewScorecard] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastHandledNonceRef = useRef<number | null>(null);

  const readiness = calculateReadiness(profile.skills, tasks);
  const overdueCount = tasks.filter((t) => t.status === 'overdue').length;

  const buildInterviewQuestions = (roleName: string) => [
    `Tell me about yourself and why you want to work as a ${roleName}.`,
    'How do you break down a hard technical problem when you get stuck?',
    'Describe a project you built recently and a bug you fixed in it.',
    `What key tools or concepts matter most for a ${roleName}?`,
    'What skill do you want to master in the next 6 months?',
  ];

  const interviewQuestions = buildInterviewQuestions(interviewRole);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const startInterviewForRole = (roleName: string) => {
    const cleanRole = roleName || profile.desiredRole;
    const questions = buildInterviewQuestions(cleanRole);
    setInterviewRole(cleanRole);
    setInterviewMode(true);
    setQuestionIndex(0);
    setInterviewScorecard([]);
    const firstQMsg: MentorMessage = {
      id: 'm-int-' + Date.now(),
      sessionId: 'session-' + profile.personaId,
      role: 'assistant',
      content: `[Practice Interview Mode - ${cleanRole} - Question 1 of 5]\n${questions[0]}`,
      timestamp: new Date().toISOString(),
    };
    onAddMessage(firstQMsg);
  };

  useEffect(() => {
    if (interviewRequest && interviewRequest.nonce !== lastHandledNonceRef.current) {
      lastHandledNonceRef.current = interviewRequest.nonce;
      startInterviewForRole(interviewRequest.role);
    }
  }, [interviewRequest]);

  const starterChips = [
    'How can I improve my Job Ready Score?',
    `Weekend project to practice ${profile.desiredRole}`,
    'Tips for technical interviews',
  ];

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend !== undefined ? textToSend : input).trim();
    if (!content || isLoading) return;

    const userMsg: MentorMessage = {
      id: 'm-' + Date.now(),
      sessionId: 'session-' + profile.personaId,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    onAddMessage(userMsg);
    if (textToSend === undefined) setInput('');
    setIsLoading(true);
    setErrorMsg(null);

    try {
      if (interviewMode) {
        const nextIdx = questionIndex + 1;
        let replyText = '';
        const newScorecard = [
          ...interviewScorecard,
          `Q${questionIndex + 1}: Clear answer with relevant examples.`,
        ];
        setInterviewScorecard(newScorecard);

        if (nextIdx < interviewQuestions.length) {
          setQuestionIndex(nextIdx);
          replyText = `[Practice Interview Feedback] Nice effort! Tip: mention one concrete example or tool you used.\n\n[Question ${nextIdx + 1} of 5]\n${interviewQuestions[nextIdx]}`;
        } else {
          setInterviewMode(false);
          replyText = `[Practice Interview Completed - ${interviewRole}] Great job finishing all 5 questions.\n\n2 Things to Practice Next:\n1. Use Situation, Task, Action, Result when talking about projects.\n2. Keep answers short, clear, and backed by projects you actually built.`;
        }

        const assistantMsg: MentorMessage = {
          id: 'm-' + (Date.now() + 1),
          sessionId: 'session-' + profile.personaId,
          role: 'assistant',
          content: replyText,
          timestamp: new Date().toISOString(),
        };
        onAddMessage(assistantMsg);
        setIsLoading(false);
        return;
      }

      const formattedHistory = [...messages, userMsg]
        .slice(-20)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, MAX_ASSISTANT_MESSAGE_LENGTH),
        }));

      const res = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: formattedHistory,
          profileContext: {
            profile,
            readiness: readiness.overallReadiness,
            overdueCount,
            tasksSummary: tasks.map((t) => ({ title: t.title, status: t.status, week: t.week })),
          },
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('AI Coach returned an unexpected response.');
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get mentor response');
      }

      const mode: 'ai-generated' | 'offline-demo' =
        data.mode === 'offline-demo' ? 'offline-demo' : 'ai-generated';
      onAssistantModeChange(mode);

      const assistantMsg: MentorMessage = {
        id: 'm-' + (Date.now() + 1),
        sessionId: 'session-' + profile.personaId,
        role: 'assistant',
        content: data.reply || 'I am here to support your career growth.',
        timestamp: new Date().toISOString(),
        mode,
      };

      onAddMessage(assistantMsg);
    } catch (err: any) {
      console.error('Mentor chat error:', err);
      setErrorMsg(err?.message || 'AI Coach is currently unavailable. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D5E3E8] shadow-xs flex flex-col h-[75vh]">
      {/* Header */}
      <div className="p-6 border-b border-[#D5E3E8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#101B2D] text-[#19B8A5] flex items-center justify-center font-bold">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold font-manrope text-[#101B2D]">AI Coach</h2>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                  assistantMode === 'offline-demo'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-[#19B8A5]/15 text-[#173B4A] border-[#19B8A5]/30'
                }`}
              >
                {assistantMode === 'offline-demo' ? 'Offline demo' : 'Live AI'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Job Ready Score: {readiness.overallReadiness}% | Overdue Tasks: {overdueCount} | Synced with Ask CareerOS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClearMessages();
              setInterviewMode(false);
              setErrorMsg(null);
            }}
            className="px-3 py-2 bg-[#EAF2F5] hover:bg-[#dce8ed] text-[#173B4A] font-bold text-xs rounded-xl border border-[#D5E3E8] flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear chat</span>
          </button>

          {!interviewMode ? (
            <button
              type="button"
              onClick={() => startInterviewForRole(profile.desiredRole)}
              className="px-4 py-2 bg-[#19B8A5] hover:bg-[#159e8f] text-[#101B2D] font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Practice Interview Mode</span>
            </button>
          ) : (
            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-full border border-indigo-200">
              Interview ({interviewRole}: {questionIndex + 1}/5)
            </span>
          )}
        </div>
      </div>

      {/* Starter Chips */}
      {messages.length <= 1 && !interviewMode && (
        <div className="px-6 py-3 bg-[#EAF2F5] border-b border-[#D5E3E8] flex flex-wrap gap-2">
          <span className="text-xs font-bold text-slate-600 self-center mr-1">Suggested Prompts:</span>
          {starterChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(chip)}
              className="text-xs bg-white text-[#173B4A] font-semibold px-3 py-1.5 rounded-xl border border-[#D5E3E8] hover:border-[#19B8A5] transition-all"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4" aria-live="polite">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div key={m.id} className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isUser ? 'bg-[#101B2D] text-white' : 'bg-[#19B8A5] text-[#101B2D] font-bold'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#101B2D] text-white rounded-tr-xs'
                    : 'bg-[#EAF2F5] text-[#101B2D] border border-[#D5E3E8] rounded-tl-xs'
                }`}
              >
                {!isUser && (
                  <span className="inline-block mb-1 px-2 py-0.5 bg-white text-[#173B4A] rounded text-[10px] font-bold border border-[#D5E3E8]">
                    {m.mode === 'offline-demo' ? 'Offline demo' : 'AI Coach'}
                  </span>
                )}
                <p className="whitespace-pre-wrap">{m.content}</p>
                <span className={`block text-[10px] mt-1.5 opacity-70 ${isUser ? 'text-right' : 'text-left'}`}>
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#19B8A5] text-[#101B2D] flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[#EAF2F5] p-4 rounded-2xl border border-[#D5E3E8] text-xs text-slate-600 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#19B8A5]" />
              <span>Thinking of advice for you...</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-xs font-bold flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Footer */}
      <div className="p-4 border-t border-[#D5E3E8] bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <label htmlFor="ai-coach-input" className="sr-only">
            Message AI Coach
          </label>
          <input
            id="ai-coach-input"
            type="text"
            value={input}
            maxLength={MAX_ASSISTANT_MESSAGE_LENGTH}
            disabled={isLoading}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              interviewMode
                ? 'Type your interview answer here...'
                : 'Ask your AI Coach about your plan or skills...'
            }
            className="flex-1 px-4 py-3 border border-[#D5E3E8] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-5 py-3 bg-[#19B8A5] hover:bg-[#159e8f] text-[#101B2D] font-bold text-xs rounded-xl transition-all shadow-xs disabled:opacity-50 flex items-center gap-2"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
