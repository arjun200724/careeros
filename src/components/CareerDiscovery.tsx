import React, { useState } from 'react';
import { UserProfile, CareerPath } from '../types';
import { Compass, Sparkles, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import { effectiveLevel } from '../lib/engine';
import { getSimpleJobName } from '../lib/constants';

interface CareerDiscoveryProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  selectedCareerPathId: string;
  onSelectCareerPath: (id: string) => void;
}

export const CareerDiscovery: React.FC<CareerDiscoveryProps> = ({
  profile,
  onUpdateProfile,
  selectedCareerPathId,
  onSelectCareerPath
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'dna' | 'discovery' | 'edit'>('dna');
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveredPaths, setDiscoveredPaths] = useState<CareerPath[]>([
    {
      id: 'backend-developer',
      title: 'Backend Developer',
      domain: 'Software & Cloud',
      rationale: 'Matches your coding skills and interest in building fast server systems.',
      matchingSkills: ['TypeScript', 'Node.js'],
      missingSkills: ['PostgreSQL & SQL', 'Docker & Cloud', 'System Architecture'],
      requiredKnowledge: ['API: a way for apps to talk', 'Database indexes'],
      difficultyTier: 'Intermediate',
      effortWeeks: 12,
      effortAssumptions: 'Based on 12 hours of study each week.',
      starterProjects: ['Fast API gateway', 'Redis cache server'],
      challenges: ['Managing heavy traffic', 'Database locking'],
      nextAction: 'Complete database search module'
    },
    {
      id: 'full-stack-developer',
      title: 'Full-Stack Developer',
      domain: 'Web Apps',
      rationale: 'Combines frontend user interfaces with backend server logic.',
      matchingSkills: ['TypeScript', 'React & Vite', 'Node.js'],
      missingSkills: ['System Architecture', 'CI/CD Pipelines'],
      requiredKnowledge: ['State management', 'REST APIs'],
      difficultyTier: 'Intermediate',
      effortWeeks: 10,
      effortAssumptions: 'Assumes 10 hours/week and basic JavaScript knowledge.',
      starterProjects: ['Real-time chat board', 'Online store app'],
      challenges: ['Syncing client data', 'Page load speed'],
      nextAction: 'Build a full-stack CRUD app'
    },
    {
      id: 'data-analyst',
      title: 'Data Analyst',
      domain: 'Data & Analytics',
      rationale: 'Focuses on querying data and building charts to answer business questions.',
      matchingSkills: ['Excel', 'SQL'],
      missingSkills: ['Python for Data Analysis', 'Tableau & Data Viz'],
      requiredKnowledge: ['SQL joins', 'Data cleaning'],
      difficultyTier: 'Entry',
      effortWeeks: 8,
      effortAssumptions: 'Assumes 12 hours/week commitment.',
      starterProjects: ['Sales trends dashboard', 'Customer retention report'],
      challenges: ['Messy spreadsheet data', 'Outliers'],
      nextAction: 'Practice SQL window functions'
    }
  ]);

  const [formData, setFormData] = useState<UserProfile>({ ...profile });
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(formData);
    setSuccessMsg('Profile updated successfully!');
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleFetchAiDiscovery = async () => {
    setIsDiscovering(true);
    try {
      const res = await fetch('/api/career/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch: formData.branch,
          skills: formData.skills,
          interests: formData.interests,
          desiredRole: formData.desiredRole
        })
      });
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response');
      }
      const data = await res.json();
      if (data.careers) {
        setDiscoveredPaths(data.careers);
      }
    } catch (err) {
      console.error('Discovery fetch error:', err);
    } finally {
      setIsDiscovering(false);
      setActiveSubTab('discovery');
    }
  };

  const strongSkills = profile.skills.filter(s => effectiveLevel(s) >= 2.5);
  const developingSkills = profile.skills.filter(s => effectiveLevel(s) < 2.5);

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#D5E3E8] shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold font-manrope text-[#101B2D]">About Me & Jobs</h2>
          <p className="text-xs text-slate-500">View your skills, learning style, and explore matching jobs.</p>
        </div>
        <div className="flex items-center bg-[#EAF2F5] p-1 rounded-xl border border-[#D5E3E8]">
          <button
            onClick={() => setActiveSubTab('dna')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'dna' ? 'bg-[#101B2D] text-white' : 'text-slate-600 hover:text-[#101B2D]'
            }`}
          >
            About Me
          </button>
          <button
            onClick={() => setActiveSubTab('discovery')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'discovery' ? 'bg-[#101B2D] text-white' : 'text-slate-600 hover:text-[#101B2D]'
            }`}
          >
            Jobs for me
          </button>
          <button
            onClick={() => setActiveSubTab('edit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'edit' ? 'bg-[#101B2D] text-white' : 'text-slate-600 hover:text-[#101B2D]'
            }`}
          >
            Edit Profile
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-[#19B8A5]/15 border border-[#19B8A5]/30 text-[#173B4A] px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#19B8A5]" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* SubTab 1: About Me Summary */}
      {activeSubTab === 'dna' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-4">
            <h3 className="text-sm font-bold font-manrope text-[#101B2D] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#19B8A5]" /> Profile Overview
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Name</span>
                <span className="font-bold text-[#101B2D]">{profile.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Education</span>
                <span className="font-bold text-[#101B2D]">{profile.education}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Branch</span>
                <span className="font-bold text-[#101B2D]">{profile.branch}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Study Hours</span>
                <span className="font-bold text-[#19B8A5]">{profile.weeklyHours} hours / wk</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Work Preference</span>
                <span className="font-bold text-[#101B2D] capitalize">{profile.workType}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-4 md:col-span-2">
            <h3 className="text-sm font-bold font-manrope text-[#101B2D] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#19B8A5]" /> About Me Summary
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Core Strengths */}
              <div className="bg-[#EAF2F5] p-3.5 rounded-xl border border-[#D5E3E8] space-y-1.5">
                <p className="font-bold text-[#101B2D] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Core Strengths
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {strongSkills.map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white text-[#173B4A] rounded text-[11px] font-semibold border">
                      {s.skillName} (Level {effectiveLevel(s)})
                    </span>
                  ))}
                  {strongSkills.length === 0 && <span className="text-slate-500">Building strengths...</span>}
                </div>
              </div>

              {/* Existing Capabilities */}
              <div className="bg-[#EAF2F5] p-3.5 rounded-xl border border-[#D5E3E8] space-y-1.5">
                <p className="font-bold text-[#101B2D] flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-[#19B8A5]" /> Existing Capabilities
                </p>
                <p className="text-slate-600 leading-relaxed">{profile.experienceSummary}</p>
              </div>

              {/* Development Areas */}
              <div className="bg-[#EAF2F5] p-3.5 rounded-xl border border-[#D5E3E8] space-y-1.5">
                <p className="font-bold text-[#101B2D] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600" /> Development Areas
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {developingSkills.map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-amber-50 text-amber-800 rounded text-[11px] font-semibold border border-amber-200">
                      {s.skillName} (Target: {s.targetLevel})
                    </span>
                  ))}
                </div>
              </div>

              {/* Recommended Next Steps */}
              <div className="bg-[#EAF2F5] p-3.5 rounded-xl border border-[#D5E3E8] space-y-1.5">
                <p className="font-bold text-[#101B2D] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#19B8A5]" /> Recommended Next Steps
                </p>
                <ul className="list-disc list-inside text-slate-600 space-y-1">
                  <li>Complete your weekly plan tasks</li>
                  <li>Add project evidence to prove skills</li>
                  <li>Compare jobs in your skills tab</li>
                </ul>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={handleFetchAiDiscovery}
                disabled={isDiscovering}
                className="px-4 py-2.5 bg-[#19B8A5] text-[#101B2D] font-bold text-xs rounded-xl hover:bg-[#159e8f] transition-all flex items-center gap-2 shadow-sm"
              >
                {isDiscovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Find Jobs For Me</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SubTab 2: Jobs for me */}
      {activeSubTab === 'discovery' && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-800 flex items-center justify-between">
            <span>This score is only a guide. It does not predict getting a job.</span>
            <span className="font-bold text-amber-900">3 Job Paths</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {discoveredPaths.map((path) => {
              const simpleTitle = getSimpleJobName(path.title);
              const isSelected = selectedCareerPathId === path.id;
              return (
                <div key={path.id} className={`bg-white rounded-2xl p-6 border shadow-xs flex flex-col justify-between transition-all ${
                  isSelected ? 'border-[#19B8A5] ring-2 ring-[#19B8A5]/20' : 'border-[#D5E3E8]'
                }`}>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full bg-[#EAF2F5] text-[#173B4A] font-bold text-[11px]">
                        {path.difficultyTier} Tier
                      </span>
                      <span className="text-xs font-semibold text-slate-500">~{path.effortWeeks} weeks</span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold font-manrope text-[#101B2D]">{simpleTitle}</h3>
                      <p className="text-xs text-[#19B8A5] font-semibold mt-0.5">{path.domain}</p>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">{path.rationale}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Skills to Learn:</p>
                      <div className="flex flex-wrap gap-1">
                        {path.missingSkills.map((skill, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-red-50 text-red-700 rounded text-[11px] font-medium border border-red-100">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Sample Projects:</p>
                      <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                        {path.starterProjects.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-100">
                    <button
                      onClick={() => onSelectCareerPath(path.id)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all ${
                        isSelected 
                          ? 'bg-[#19B8A5] text-[#101B2D] shadow-sm' 
                          : 'bg-[#101B2D] hover:bg-[#173B4A] text-white'
                      }`}
                    >
                      {isSelected ? 'Active Target Job' : 'Choose This Job'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 3: Edit Profile */}
      {activeSubTab === 'edit' && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-6 max-w-2xl mx-auto">
          <h3 className="text-base font-bold font-manrope text-[#101B2D]">Edit Profile</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Preferred Name</label>
              <input
                type="text"
                value={formData.preferredName}
                onChange={e => setFormData({ ...formData, preferredName: e.target.value })}
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Education Program</label>
              <input
                type="text"
                value={formData.education}
                onChange={e => setFormData({ ...formData, education: e.target.value })}
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Job</label>
              <input
                type="text"
                value={formData.desiredRole}
                onChange={e => setFormData({ ...formData, desiredRole: e.target.value })}
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Study Hours Each Week (3 - 25)</label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="3"
                  max="25"
                  value={formData.weeklyHours}
                  onChange={e => setFormData({ ...formData, weeklyHours: Number(e.target.value) })}
                  className="flex-1 accent-[#19B8A5]"
                />
                <span className="font-bold text-[#19B8A5] text-sm">{formData.weeklyHours} hrs/wk</span>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Short-Term Goal</label>
              <textarea
                rows={2}
                value={formData.shortTermGoal}
                onChange={e => setFormData({ ...formData, shortTermGoal: e.target.value })}
                className="w-full px-3 py-2 border border-[#D5E3E8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#19B8A5]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#19B8A5] text-[#101B2D] font-bold text-xs rounded-xl hover:bg-[#159e8f] transition-all shadow-sm"
            >
              Save Profile Changes
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
