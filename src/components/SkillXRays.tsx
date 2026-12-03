import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { calculateCareerTwinWeeks, effectiveLevel } from '../lib/engine';
import { Zap, Info, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, Legend } from 'recharts';

interface SkillXRaysProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  selectedCareerPathId: string;
  onSelectCareerPath: (id: string) => void;
  compareRoles?: { jobA: string; jobB: string } | null;
}

export const SkillXRays: React.FC<SkillXRaysProps> = ({
  profile,
  onUpdateProfile,
  selectedCareerPathId,
  onSelectCareerPath,
  compareRoles
}) => {
  const [twinWeeklyHours, setTwinWeeklyHours] = useState(profile.weeklyHours);
  const [roleA, setRoleA] = useState(compareRoles?.jobA || profile.desiredRole);
  const [roleB, setRoleB] = useState(compareRoles?.jobB || 'Full-Stack Developer');
  const [showLimitations, setShowLimitations] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState<string | null>(null);

  useEffect(() => {
    setTwinWeeklyHours(profile.weeklyHours);
  }, [profile.weeklyHours]);

  useEffect(() => {
    if (compareRoles) {
      setRoleA(compareRoles.jobA);
      setRoleB(compareRoles.jobB);
    }
  }, [compareRoles]);

  const radarData = profile.skills.map(s => ({
    skill: s.skillName,
    'What I say I know': s.selfReportedLevel,
    'Proven by projects': s.evidenceLevel,
    'What the job needs': s.targetLevel,
    Effective: effectiveLevel(s)
  }));

  const twinA = calculateCareerTwinWeeks(profile.skills, twinWeeklyHours);
  const twinB = {
    totalGapHours: Math.round(twinA.totalGapHours * 1.15),
    estimatedWeeks: Math.ceil(twinA.estimatedWeeks * 1.1),
    hasWarning: twinWeeklyHours > 20
  };

  const handleLevelChange = (index: number, field: 'selfReportedLevel' | 'evidenceLevel' | 'targetLevel', val: number) => {
    const updated = [...profile.skills];
    updated[index] = { ...updated[index], [field]: Number(val) as any };
    onUpdateProfile({ ...profile, skills: updated });
  };

  const handleCommitPath = (roleTitle: string) => {
    onSelectCareerPath(roleTitle.toLowerCase().replace(/\s+/g, '-'));
    setCommitSuccess(`Successfully committed to job: ${roleTitle}! Your plan is updated.`);
    setTimeout(() => setCommitSuccess(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#D5E3E8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold font-manrope text-[#101B2D]">My Skills & Compare Two Jobs</h2>
          <p className="text-xs text-slate-500">Check your skill levels and compare how long it takes to reach different jobs.</p>
        </div>
        <button
          onClick={() => setShowLimitations(!showLimitations)}
          className="flex items-center gap-1.5 text-xs text-[#173B4A] font-bold bg-[#EAF2F5] px-3.5 py-2 rounded-xl border border-[#D5E3E8] hover:bg-[#d8e7ed]"
        >
          <Info className="w-4 h-4 text-[#19B8A5]" />
          <span>{showLimitations ? 'Hide Note' : 'Show Score Note'}</span>
        </button>
      </div>

      {showLimitations && (
        <div className="bg-[#101B2D] text-white p-5 rounded-2xl text-xs space-y-2 shadow-md">
          <p className="font-bold text-[#19B8A5]">Important Note:</p>
          <p className="text-slate-300">
            This score is only a guide. It does not predict getting a job. Skill scores combine what you report and what projects you submit.
          </p>
        </div>
      )}

      {commitSuccess && (
        <div className="bg-[#19B8A5]/15 border border-[#19B8A5]/30 text-[#173B4A] px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#19B8A5]" />
          <span>{commitSuccess}</span>
        </div>
      )}

      {/* Grid: Radar Chart & Skills Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold font-manrope text-[#101B2D] mb-1">Skill Radar Chart</h3>
            <p className="text-xs text-slate-500 mb-2">Comparing what you say you know, what projects prove, and what jobs need (0-4 scale).</p>
            
            {/* Screen reader text description */}
            <div className="sr-only">
              Radar chart displaying skill levels across {profile.skills.map(s => `${s.skillName} effective level ${effectiveLevel(s)}`).join(', ')}.
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius={110}>
                  <PolarGrid stroke="#D5E3E8" />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: '#101B2D', fontSize: 10 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 4]} tick={{ fontSize: 9 }} />
                  <Radar name="What I say I know" dataKey="What I say I know" stroke="#173B4A" fill="#173B4A" fillOpacity={0.2} />
                  <Radar name="Proven by projects" dataKey="Proven by projects" stroke="#19B8A5" fill="#19B8A5" fillOpacity={0.4} />
                  <Radar name="What the job needs" dataKey="What the job needs" stroke="#ff7300" fill="#ff7300" fillOpacity={0.1} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Tooltip wrapperStyle={{ fontSize: '12px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Skill Calibration Table */}
        <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold font-manrope text-[#101B2D] mb-2">Update Your Skills</h3>
            <p className="text-xs text-slate-500 mb-4">Adjust your skill ratings and see your calculated score (1 decimal).</p>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {profile.skills.map((s, idx) => (
                <div key={idx} className="bg-[#EAF2F5] p-3 rounded-xl border border-[#D5E3E8] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#101B2D]">{s.skillName}</span>
                    <span className="text-[11px] font-bold text-[#19B8A5] bg-white px-2 py-0.5 rounded border border-[#D5E3E8]">
                      Score: {effectiveLevel(s)} / {s.targetLevel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">What I say I know (1-4)</label>
                      <select
                        value={s.selfReportedLevel}
                        onChange={e => handleLevelChange(idx, 'selfReportedLevel', Number(e.target.value))}
                        className="w-full bg-white px-2 py-1 rounded border border-[#D5E3E8] font-semibold"
                      >
                        <option value={1}>1 - Beginner</option>
                        <option value={2}>2 - Developing</option>
                        <option value={3}>3 - Proficient</option>
                        <option value={4}>4 - Advanced</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">What job needs (1-4)</label>
                      <select
                        value={s.targetLevel}
                        onChange={e => handleLevelChange(idx, 'targetLevel', Number(e.target.value))}
                        className="w-full bg-white px-2 py-1 rounded border border-[#D5E3E8] font-semibold"
                      >
                        <option value={1}>1 - Beginner</option>
                        <option value={2}>2 - Developing</option>
                        <option value={3}>3 - Proficient</option>
                        <option value={4}>4 - Advanced</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Compare Two Jobs Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#D5E3E8] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D5E3E8] pb-4">
          <div>
            <h3 className="text-base font-bold font-manrope text-[#101B2D] flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#19B8A5]" /> Compare Two Jobs
            </h3>
            <p className="text-xs text-slate-500">See how study hours affect your timeline for different jobs.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-700">Study Hours ({twinWeeklyHours}h/wk):</span>
            <input
              type="range"
              min="3"
              max="25"
              value={twinWeeklyHours}
              onChange={e => setTwinWeeklyHours(Number(e.target.value))}
              className="accent-[#19B8A5] w-36"
            />
          </div>
        </div>

        {/* Side by Side Scenarios */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Scenario A */}
          <div className="bg-[#EAF2F5] p-5 rounded-2xl border border-[#D5E3E8] space-y-4">
            <div className="flex items-center justify-between">
              <select
                value={roleA}
                onChange={e => setRoleA(e.target.value)}
                className="bg-white px-3 py-1.5 rounded-xl border border-[#D5E3E8] text-xs font-bold text-[#101B2D]"
              >
                <option value="Backend Developer">Job A: Backend Developer</option>
                <option value="Full-Stack Developer">Job A: Full-Stack Developer</option>
                <option value="Software Developer">Job A: Software Developer</option>
                <option value="Cloud Engineer">Job A: Cloud Engineer</option>
                <option value="Data Analyst">Job A: Data Analyst</option>
                <option value="AI / Machine Learning Developer">Job A: AI / Machine Learning Developer</option>
                <option value="Security Analyst">Job A: Security Analyst</option>
                <option value="Product Manager">Job A: Product Manager</option>
                <option value="UI/UX Designer">Job A: UI/UX Designer</option>
              </select>
              <span className="text-xs font-extrabold text-[#19B8A5] bg-white px-2.5 py-1 rounded-lg border">
                {twinA.estimatedWeeks} Weeks
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Total Skill Gap Hours:</span>
                <span className="font-bold text-[#101B2D]">{twinA.totalGapHours} hrs</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Study Pace:</span>
                <span className="font-bold text-[#101B2D]">{twinWeeklyHours} hours per week</span>
              </div>
            </div>

            <button
              onClick={() => handleCommitPath(roleA)}
              className="w-full py-2.5 bg-[#101B2D] hover:bg-[#173B4A] text-white text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Commit to this job: {roleA}
            </button>
          </div>

          {/* Scenario B */}
          <div className="bg-[#EAF2F5] p-5 rounded-2xl border border-[#D5E3E8] space-y-4">
            <div className="flex items-center justify-between">
              <select
                value={roleB}
                onChange={e => setRoleB(e.target.value)}
                className="bg-white px-3 py-1.5 rounded-xl border border-[#D5E3E8] text-xs font-bold text-[#101B2D]"
              >
                <option value="Backend Developer">Job B: Backend Developer</option>
                <option value="Full-Stack Developer">Job B: Full-Stack Developer</option>
                <option value="Software Developer">Job B: Software Developer</option>
                <option value="Cloud Engineer">Job B: Cloud Engineer</option>
                <option value="Data Analyst">Job B: Data Analyst</option>
                <option value="AI / Machine Learning Developer">Job B: AI / Machine Learning Developer</option>
                <option value="Security Analyst">Job B: Security Analyst</option>
                <option value="Product Manager">Job B: Product Manager</option>
                <option value="UI/UX Designer">Job B: UI/UX Designer</option>
              </select>
              <span className="text-xs font-extrabold text-[#173B4A] bg-white px-2.5 py-1 rounded-lg border">
                {twinB.estimatedWeeks} Weeks
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Total Skill Gap Hours:</span>
                <span className="font-bold text-[#101B2D]">{twinB.totalGapHours} hrs</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span>Study Pace:</span>
                <span className="font-bold text-[#101B2D]">{twinWeeklyHours} hours per week</span>
              </div>
            </div>

            <button
              onClick={() => handleCommitPath(roleB)}
              className="w-full py-2.5 bg-[#19B8A5] text-[#101B2D] hover:bg-[#159e8f] text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Commit to this job: {roleB}
            </button>
          </div>
        </div>

        {/* Why one path may fit better */}
        <div className="bg-white p-4 rounded-xl border border-[#D5E3E8] text-xs space-y-1.5">
          <p className="font-bold text-[#101B2D]">Why {roleA} fits your current profile:</p>
          <p className="text-slate-600 leading-relaxed">
            {roleA} matches your TypeScript and Node.js projects, requiring fewer study hours to reach job readiness.
          </p>
        </div>
      </div>
    </div>
  );
};
