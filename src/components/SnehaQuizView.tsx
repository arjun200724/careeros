import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Sparkles, CheckCircle2, BookOpen, Loader2, Award } from 'lucide-react';

interface SnehaQuizViewProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
}

export const SnehaQuizView: React.FC<SnehaQuizViewProps> = ({
  profile,
  onUpdateProfile
}) => {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recommendations, setRecommendations] = useState<any | null>(null);

  const questions = [
    { id: 1, q: 'What do you enjoy most in school?', options: ['Solving math and physics puzzles', 'Learning biology and life science', 'Business, accounts, and economics', 'Building practical things with tools'] },
    { id: 2, q: 'How do you prefer to solve problems?', options: ['Using formulas and logic', 'Observing experiments', 'Reading case studies and market trends', 'Hands-on tinkering'] },
    { id: 3, q: 'Which career area sounds most exciting?', options: ['Software engineer or data scientist', 'Doctor, researcher, or biotech', 'Financial analyst or business owner', 'Mechanical or civil engineer'] },
    { id: 4, q: 'What is your favorite subject?', options: ['Mathematics', 'Science', 'Social Studies / Commerce', 'Computer Science'] },
    { id: 5, q: 'How do you learn best?', options: ['Step-by-step logic', 'Visual diagrams and lab work', 'Group discussions and writing', 'Building projects'] },
    { id: 6, q: 'Do you like coding or computers?', options: ['Yes, very much', 'Somewhat', 'Not really', 'I want to learn'] },
    { id: 7, q: 'What is your goal after Class 10?', options: ['Take MPC and prepare for engineering', 'Take BiPC for medical science', 'Take Commerce / Arts', 'Join Polytechnic / Diploma'] },
    { id: 8, q: 'How many hours can you study weekly?', options: ['10-15 hours', '15-20 hours', '5-10 hours', '8-12 hours'] },
    { id: 9, q: 'What type of tasks do you find most fun?', options: ['Coding a small webpage or logic puzzle', 'Growing plants or science experiments', 'Budgeting pocket money', 'Repairing gadgets'] },
    { id: 10, q: 'Are you ready for a 12-week foundation plan?', options: ['Yes, absolutely!', 'Let us see', 'Maybe later', 'Ready!'] }
  ];

  const handleSelectOption = (qId: number, opt: string) => {
    setAnswers({ ...answers, [qId]: opt });
  };

  const handleSubmitQuiz = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/career/class10-streams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      });
      const data = await res.json();
      setRecommendations(data);
    } catch (err) {
      console.error('Quiz error:', err);
      // Fallback recommendations
      setRecommendations({
        mode: 'offline-demo',
        streams: [
          { name: 'MPC Stream (Math, Physics, Chemistry)', reason: 'Strong match for your math and logic aptitude.', subjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'], starterPlan: 'Week 1-4: Algebra basics. Week 5-8: Motion physics. Week 9-12: Basic HTML project.' },
          { name: 'Polytechnic Diploma in Computer Engineering', reason: 'Great for hands-on learners who want practical tech skills early.', subjects: ['Programming Fundamentals', 'Basic Electronics', 'Applied Math'], starterPlan: 'Week 1-4: Logic gates. Week 5-8: Python basics. Week 9-12: Calculator app project.' },
          { name: 'BiPC Stream (Biology, Physics, Chemistry)', reason: 'Fits your interest in science experiments and life sciences.', subjects: ['Biology', 'Chemistry', 'Physics'], starterPlan: 'Week 1-4: Cell biology. Week 5-8: Chemical bonding. Week 9-12: Science fair project.' }
        ]
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white p-6 rounded-2xl border border-[#D5E3E8] shadow-xs">
        <span className="px-3 py-1 bg-[#19B8A5]/15 text-[#173B4A] rounded-full text-xs font-bold border border-[#19B8A5]/30 inline-flex items-center gap-1.5 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[#19B8A5]" /> Class 10 Stream Discovery Quiz
        </span>
        <h2 className="text-xl font-extrabold font-manrope text-[#101B2D]">Find Your Best Path After Class 10</h2>
        <p className="text-xs text-slate-500 mt-1">Answer 10 quick questions about your interests and aptitudes. General guidance, not official admissions or cutoffs.</p>
      </div>

      {!recommendations ? (
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-6">
          <div className="space-y-6">
            {questions.map((item, idx) => (
              <div key={item.id} className="bg-[#EAF2F5] p-4 rounded-xl border border-[#D5E3E8] space-y-3">
                <p className="text-xs font-bold text-[#101B2D]">
                  Q{idx + 1}. {item.q}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {item.options.map((opt, oIdx) => {
                    const isSelected = answers[item.id] === opt;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => handleSelectOption(item.id, opt)}
                        className={`p-3 rounded-xl font-semibold text-left transition-all border ${
                          isSelected 
                            ? 'bg-[#19B8A5] text-[#101B2D] border-[#19B8A5] shadow-xs' 
                            : 'bg-white text-slate-700 border-[#D5E3E8] hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              onClick={handleSubmitQuiz}
              disabled={Object.keys(answers).length < 10 || isSubmitting}
              className="px-6 py-3 bg-[#19B8A5] hover:bg-[#159e8f] text-[#101B2D] font-bold text-xs rounded-xl transition-all shadow-xs disabled:opacity-50 flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Get Stream Recommendations ({Object.keys(answers).length}/10 answered)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-800">
            <strong>General guidance:</strong> Stream recommendations are based on your quiz answers. Check with your school counselor for final decisions. ({recommendations.warning || 'Sample output, not real AI'})
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommendations.streams?.map((stream: any, i: number) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="px-2.5 py-1 rounded bg-[#EAF2F5] text-[#173B4A] font-bold text-[11px]">
                    Option {i + 1}
                  </span>
                  <h3 className="text-base font-bold font-manrope text-[#101B2D]">{stream.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{stream.reason}</p>

                  <div className="space-y-1 pt-2">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">Key Subjects:</p>
                    <div className="flex flex-wrap gap-1">
                      {stream.subjects?.map((sub: string, sIdx: number) => (
                        <span key={sIdx} className="px-2 py-0.5 bg-[#EAF2F5] text-[#173B4A] rounded text-[11px] font-semibold border">
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#EAF2F5] p-3 rounded-xl text-xs text-slate-700 space-y-1 border border-[#D5E3E8]">
                    <p className="font-bold text-[#101B2D]">12-Week Starter Plan:</p>
                    <p>{stream.starterPlan}</p>
                  </div>
                </div>

                <button
                  onClick={() => setRecommendations(null)}
                  className="w-full py-2.5 bg-[#101B2D] text-white text-xs font-bold rounded-xl hover:bg-[#173B4A] transition-all"
                >
                  Retake Quiz
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
