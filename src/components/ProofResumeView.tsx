import React, { useState } from 'react';
import { SkillEvidence, UserProfile } from '../types';
import { mapRubricScoreToLevel } from '../lib/engine';
import { ExternalLink, Loader2, Sparkles } from 'lucide-react';

interface ProofResumeViewProps {
  evidenceList: SkillEvidence[];
  onAddEvidence: (ev: SkillEvidence) => void;
  profile: UserProfile;
}

export const ProofResumeView: React.FC<ProofResumeViewProps> = ({
  evidenceList,
  onAddEvidence,
  profile
}) => {
  const [activeTab, setActiveTab] = useState<'passport' | 'submit' | 'resume'>('passport');
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [contribution, setContribution] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<any | null>(null);

  const [resumeText, setResumeText] = useState(profile.experienceSummary + '\n- Built full-stack apps with TypeScript and Node.js\n- Created responsive UIs with React and Tailwind CSS');
  const [isAnalyzingResume, setIsAnalyzingResume] = useState(false);
  const [resumeResult, setResumeResult] = useState<any | null>(null);

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsEvaluating(true);

    const techArray = technologies.split(',').map(t => t.trim()).filter(Boolean);

    try {
      const res = await fetch('/api/evidence/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          technologies: techArray,
          repoUrl,
          contribution
        })
      });
      const ct = res.headers.get('content-type');
      if (!ct || !ct.includes('application/json')) {
        throw new Error('Server returned non-JSON response');
      }
      const data = await res.json();
      
      const scores = data.rubricScores || { technicalRelevance: 18, implementationDepth: 18, problemSolving: 17, complexity: 17, clarity: 18 };
      const sumTotal = (scores.technicalRelevance || 0) + (scores.implementationDepth || 0) + (scores.problemSolving || 0) + (scores.complexity || 0) + (scores.clarity || 0);

      const hasRepo = Boolean(repoUrl && repoUrl.length > 5);
      const computedLevel = mapRubricScoreToLevel(sumTotal, hasRepo, evidenceList.length + 1);

      const newEvidence: SkillEvidence = {
        id: 'ev-' + Date.now(),
        title,
        description,
        technologies: techArray,
        repoUrl,
        contribution,
        challenges: 'Faced scaling and performance hurdles.',
        outcomes: 'Delivered high-performance module.',
        rubricScores: scores,
        totalScore: sumTotal,
        evidenceLevel: computedLevel,
        createdAt: '25 Oct 2026'
      };

      onAddEvidence(newEvidence);
      setEvalResult({ ...data, totalScore: sumTotal });
    } catch (err) {
      console.error('Evidence evaluation failed:', err);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleAnalyzeResume = async () => {
    setIsAnalyzingResume(true);
    try {
      const res = await fetch('/api/resume/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          targetRole: profile.desiredRole
        })
      });
      const ct = res.headers.get('content-type');
      if (!ct || !ct.includes('application/json')) {
        throw new Error('Server returned non-JSON response');
      }
      const data = await res.json();
      setResumeResult(data);
    } catch (err) {
      console.error('Resume analysis failed:', err);
    } finally {
      setIsAnalyzingResume(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-white p-6 rounded-2xl border border-[#D5E3E8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold font-manrope text-[#101B2D]">My Projects & Resume</h2>
          <p className="text-xs text-slate-500">Add your projects for AI review and check your resume against target jobs.</p>
        </div>
        <div className="flex items-center bg-[#EAF2F5] p-1 rounded-xl border border-[#D5E3E8]">
          <button
            onClick={() => setActiveTab('passport')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'passport' ? 'bg-[#101B2D] text-white' : 'text-slate-600 hover:text-[#101B2D]'
            }`}
          >
            My Projects
          </button>
          <button
            onClick={() => setActiveTab('submit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'submit' ? 'bg-[#101B2D] text-white' : 'text-slate-600 hover:text-[#101B2D]'
            }`}
          >
            Add a Project
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'resume' ? 'bg-[#101B2D] text-white' : 'text-slate-600 hover:text-[#101B2D]'
            }`}
          >
            Resume Helper
          </button>
        </div>
      </div>

      {/* SubTab 1: Projects Grid */}
      {activeTab === 'passport' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-800 flex items-center justify-between">
            <span>AI checked your project description. This is not an official certificate.</span>
            <span className="font-bold text-amber-900">{evidenceList.length} AI-evaluated submissions</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {evidenceList.map((ev) => (
              <div key={ev.id} className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#19B8A5]/15 text-[#173B4A] font-bold text-[11px] border border-[#19B8A5]/30">
                      Score: {ev.totalScore}/100 (Level {ev.evidenceLevel})
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">{ev.createdAt}</span>
                  </div>

                  <h3 className="text-base font-bold font-manrope text-[#101B2D]">{ev.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ev.technologies.map((tech, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-[#EAF2F5] text-[#173B4A] rounded-lg text-[11px] font-semibold border border-[#D5E3E8]">
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="bg-[#EAF2F5] p-3 rounded-xl text-xs space-y-1.5 border border-[#D5E3E8]">
                    <div className="flex justify-between font-bold text-[#101B2D] border-b border-slate-200 pb-1">
                      <span>Rubric Breakdown (Sum: {ev.totalScore}/100):</span>
                      <span>Level {ev.evidenceLevel}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-600">
                      <div>Technical Relevance: {ev.rubricScores.technicalRelevance}/20</div>
                      <div>Implementation Depth: {ev.rubricScores.implementationDepth}/20</div>
                      <div>Problem-Solving: {ev.rubricScores.problemSolving}/20</div>
                      <div>Complexity: {ev.rubricScores.complexity}/20</div>
                      <div>Clarity: {ev.rubricScores.clarity}/20</div>
                    </div>
                    <p className="text-[10px] text-slate-500 italic mt-1">
                      Score mapping: &lt;25 → L0, 25-49 → L1, 50-69 → L2, 70-84 → L3, ≥85 → L4.
                    </p>
                  </div>
                </div>

                {ev.repoUrl && (
                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <a
                      href={ev.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173B4A] hover:text-[#19B8A5]"
                    >
                      <span>Repository Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SubTab 2: Add Project Form */}
      {activeTab === 'submit' && (
        <form onSubmit={handleSubmitEvidence} className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-6 max-w-2xl mx-auto">
          <div>
            <h3 className="text-base font-bold font-manrope text-[#101B2D]">Add a Project</h3>
            <p className="text-xs text-slate-500">Provide project details so AI can review your work and upgrade your skills.</p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Project Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Real-Time Chat App"
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Project Description</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe what your app does and how it works..."
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Technologies Used (comma separated)</label>
              <input
                type="text"
                required
                value={technologies}
                onChange={e => setTechnologies(e.target.value)}
                placeholder="TypeScript, Node.js, Express, PostgreSQL"
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Repository URL (optional)</label>
              <input
                type="text"
                value={repoUrl}
                onChange={e => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/project"
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Your Contribution</label>
              <textarea
                rows={2}
                required
                value={contribution}
                onChange={e => setContribution(e.target.value)}
                placeholder="What parts did you build yourself?"
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={isEvaluating}
              className="px-6 py-2.5 bg-[#19B8A5] text-[#101B2D] font-bold text-xs rounded-xl hover:bg-[#159e8f] transition-all flex items-center gap-2 shadow-sm"
            >
              {isEvaluating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Review Project</span>
            </button>
          </div>

          {evalResult && (
            <div className="bg-[#EAF2F5] p-4 rounded-xl border border-[#D5E3E8] space-y-2 text-xs">
              <p className="font-bold text-[#101B2D]">Review Score ({evalResult.totalScore}/100):</p>
              <p className="text-slate-600">{evalResult.justification}</p>
            </div>
          )}
        </form>
      )}

      {/* SubTab 3: Resume Helper */}
      {activeTab === 'resume' && (
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-6 max-w-2xl mx-auto">
          <div>
            <h3 className="text-base font-bold font-manrope text-[#101B2D]">Resume Helper</h3>
            <p className="text-xs text-slate-500">Paste your resume text to check alignment against your target job ({profile.desiredRole}).</p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Resume Text</label>
              <textarea
                rows={5}
                value={resumeText}
                onChange={e => setResumeText(e.target.value)}
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <button
              onClick={handleAnalyzeResume}
              disabled={isAnalyzingResume}
              className="px-6 py-2.5 bg-[#101B2D] text-white font-bold text-xs rounded-xl hover:bg-[#173B4A] transition-all flex items-center gap-2 shadow-sm"
            >
              {isAnalyzingResume ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Check Resume Alignment</span>
            </button>

            {resumeResult && (
              <div className="bg-[#EAF2F5] p-4 rounded-xl border border-[#D5E3E8] space-y-3 text-xs">
                <div>
                  <p className="font-bold text-[#101B2D] mb-1">Feedback:</p>
                  <p className="text-slate-600">{resumeResult.alignmentFeedback}</p>
                </div>
                <div>
                  <p className="font-bold text-[#101B2D] mb-1">Missing Keywords:</p>
                  <div className="flex flex-wrap gap-1">
                    {resumeResult.missingKeywords.map((kw: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[11px] font-medium border border-red-100">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-bold text-[#101B2D] mb-1">Suggestions:</p>
                  <ul className="list-disc list-inside text-slate-600 space-y-1">
                    {resumeResult.suggestions.map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
