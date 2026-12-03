import React, { useState } from 'react';
import { OpportunityItem, UserProfile, SkillAssessment } from '../types';
import { evaluateOpportunities } from '../lib/engine';
import { Calendar, Plus, ExternalLink, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface OpportunitiesViewProps {
  opportunities: OpportunityItem[];
  profile: UserProfile;
  onAddOpportunity: (op: OpportunityItem) => void;
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  opportunities,
  profile,
  onAddOpportunity
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'Hackathon' | 'Internship' | 'Scholarship' | 'Event'>('Hackathon');
  const [deadline, setDeadline] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [skillsNeeded, setSkillsNeeded] = useState('');
  const [link, setLink] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const evaluatedOps = evaluateOpportunities(opportunities, profile.skills);
  const imminentOps = evaluatedOps.filter(op => op.urgencyTag === 'Due in 3 days');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newOp: OpportunityItem = {
      id: 'op-' + Date.now(),
      name,
      type,
      deadline,
      eligibility,
      skillsNeeded: skillsNeeded.split(',').map(s => s.trim()).filter(Boolean),
      link: link || 'https://example.com',
      whyFitAi: 'AI fit analysis: Matches your skill profile and learning goals.',
      isSample: false
    };
    onAddOpportunity(newOp);
    setName('');
    setDeadline('');
    setEligibility('');
    setSkillsNeeded('');
    setLink('');
    setShowAddModal(false);
    setSuccessMsg('Opportunity added successfully!');
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Add Button */}
      <div className="bg-white p-6 rounded-2xl border border-[#D5E3E8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold font-manrope text-[#101B2D]">Opportunity Tracker</h2>
          <p className="text-xs text-slate-500">Discover hackathons, internships, and scholarships matched to your proven skills.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 bg-[#19B8A5] text-[#101B2D] font-bold text-xs rounded-xl hover:bg-[#159e8f] transition-all flex items-center gap-2 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add Opportunity</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-[#19B8A5]/15 border border-[#19B8A5]/30 text-[#173B4A] px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#19B8A5]" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Reminder Banner for items due within 3 days */}
      {imminentOps.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-3 shadow-xs">
          <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-amber-900">Urgent Deadline Reminder ({imminentOps.length} items due soon)</h4>
            <p className="text-xs text-amber-700 mt-0.5">
              You have opportunities closing within 3 days: <strong className="font-bold">{imminentOps.map(o => o.name).join(', ')}</strong>. Apply now!
            </p>
          </div>
        </div>
      )}

      {/* Opportunities List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {evaluatedOps.map((op) => (
          <div key={op.id} className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-[#EAF2F5] text-[#173B4A] font-bold text-[11px]">
                  {op.type}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  op.urgencyTag === 'Due in 3 days' ? 'bg-red-100 text-red-800' :
                  op.urgencyTag === 'This week' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                }`}>
                  {op.urgencyTag} ({op.daysLeft} days left)
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold font-manrope text-[#101B2D]">{op.name}</h3>
                <p className="text-xs text-[#19B8A5] font-semibold mt-0.5">Skill Match: {op.matchPct}%</p>
                <p className="text-xs text-slate-600 mt-2"><strong>Eligibility:</strong> {op.eligibility}</p>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {op.skillsNeeded.map((sk, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-[#EAF2F5] text-[#173B4A] rounded text-[11px] font-medium border border-[#D5E3E8]">
                    {sk}
                  </span>
                ))}
              </div>

              {op.whyFitAi && (
                <div className="bg-[#EAF2F5] p-3 rounded-xl text-xs text-slate-700 space-y-1 border border-[#D5E3E8]">
                  <p className="font-bold text-[#101B2D] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#19B8A5]" /> AI Fit Analysis:
                  </p>
                  <p>{op.whyFitAi}</p>
                </div>
              )}

              {op.isSample && (
                <p className="text-[10px] text-slate-400 italic">Sample entry. Check the official site.</p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <a
                href={op.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173B4A] hover:text-[#19B8A5]"
              >
                <span>Official Site / Apply</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddSubmit} className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#D5E3E8] shadow-2xl space-y-4">
            <h3 className="text-base font-bold font-manrope text-[#101B2D]">Add Opportunity</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Opportunity Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. AI Hackathon 2026"
                  className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Type</label>
                <select
                  value={type}
                  onChange={e => setType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl font-semibold"
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="Internship">Internship</option>
                  <option value="Scholarship">Scholarship</option>
                  <option value="Event">Event</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deadline Date</label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={e => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Eligibility</label>
                <input
                  type="text"
                  required
                  value={eligibility}
                  onChange={e => setEligibility(e.target.value)}
                  placeholder="e.g. Open to undergrads"
                  className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Skills Needed (comma separated)</label>
                <input
                  type="text"
                  required
                  value={skillsNeeded}
                  onChange={e => setSkillsNeeded(e.target.value)}
                  placeholder="TypeScript, Python, SQL"
                  className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Link URL</label>
                <input
                  type="url"
                  value={link}
                  onChange={e => setLink(e.target.value)}
                  placeholder="https://example.com/apply"
                  className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#19B8A5] text-[#101B2D] rounded-xl text-xs font-bold shadow-xs hover:bg-[#159e8f]"
              >
                Save Opportunity
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
