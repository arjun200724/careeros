import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Menu, User, RefreshCw, AlertTriangle } from 'lucide-react';

interface TopBarProps {
  activePersonaId: 'aarav' | 'priya' | 'sneha' | 'blank';
  setActivePersonaId: (id: 'aarav' | 'priya' | 'sneha' | 'blank') => void;
  profiles: Record<'aarav' | 'priya' | 'sneha' | 'blank', UserProfile>;
  onToggleMobile: () => void;
  onResetData: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activePersonaId,
  setActivePersonaId,
  profiles,
  onToggleMobile,
  onResetData
}) => {
  const currentProfile = profiles[activePersonaId];
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#D5E3E8] px-4 lg:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleMobile}
            className="lg:hidden p-2 rounded-xl text-[#101B2D] hover:bg-[#EAF2F5] transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold font-manrope text-[#101B2D]">
                {currentProfile.preferredName}'s Career OS
              </h2>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#19B8A5]/15 text-[#173B4A] border border-[#19B8A5]/30">
                {activePersonaId === 'blank' ? 'Custom Profile' : 'Demo Persona'}
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              {currentProfile.desiredRole} • {currentProfile.education}
            </p>
          </div>
        </div>

        {/* Persona Switcher & Actions */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#EAF2F5] p-1 rounded-xl border border-[#D5E3E8]">
            <span className="text-xs font-bold text-slate-600 px-2.5 hidden md:inline flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-[#19B8A5]" /> Persona:
            </span>
            <button
              onClick={() => setActivePersonaId('aarav')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activePersonaId === 'aarav'
                  ? 'bg-[#101B2D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#101B2D]'
              }`}
            >
              Aarav <span className="text-[10px] opacity-75 hidden sm:inline">(CSE)</span>
            </button>
            <button
              onClick={() => setActivePersonaId('priya')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activePersonaId === 'priya'
                  ? 'bg-[#101B2D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#101B2D]'
              }`}
            >
              Priya <span className="text-[10px] opacity-75 hidden sm:inline">(Analytics)</span>
            </button>
            <button
              onClick={() => setActivePersonaId('sneha')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activePersonaId === 'sneha'
                  ? 'bg-[#101B2D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#101B2D]'
              }`}
            >
              Sneha <span className="text-[10px] opacity-75 hidden sm:inline">(Class 10)</span>
            </button>
            <button
              onClick={() => setActivePersonaId('blank')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activePersonaId === 'blank'
                  ? 'bg-[#101B2D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#101B2D]'
              }`}
            >
              Blank
            </button>
          </div>

          <button
            onClick={() => setShowConfirmModal(true)}
            title="Reset this persona's demo data"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-[#EAF2F5] hover:bg-[#d8e7ed] transition-colors border border-[#D5E3E8]"
          >
            <RefreshCw className="w-4 h-4 text-[#19B8A5]" />
            <span className="hidden sm:inline">Reset Data</span>
          </button>
        </div>
      </header>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#D5E3E8] shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold font-manrope text-[#101B2D]">Reset Demo Data?</h3>
                <p className="text-xs text-slate-500">This will reset all personas, tasks, and evidence to factory default states.</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onResetData();
                  setShowConfirmModal(false);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs"
              >
                Yes, Reset All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
