import React from 'react';
import { X, ShieldCheck, Sparkles, Database, RefreshCw } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onResetData
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#D5E3E8] shadow-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-[#D5E3E8] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#173B4A] text-white flex items-center justify-center font-bold">
              OS
            </div>
            <div>
              <h3 className="text-lg font-bold font-manrope text-[#101B2D]">Settings & How It Works</h3>
              <p className="text-xs text-slate-500">How CareerOS works for college students</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-[#101B2D] hover:bg-[#EAF2F5] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-700">
          <div className="bg-[#EAF2F5] rounded-xl p-4 border border-[#D5E3E8] space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#173B4A]">
              <ShieldCheck className="w-4 h-4 text-[#19B8A5]" />
              <span>1. How scores are worked out</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Your Job Ready Score and study weeks are calculated using documented local weights. AI never calculates scores or hours. This score is only a guide. It does not predict getting a job.
            </p>
          </div>

          <div className="bg-[#EAF2F5] rounded-xl p-4 border border-[#D5E3E8] space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#173B4A]">
              <Sparkles className="w-4 h-4 text-[#19B8A5]" />
              <span>2. AI Assistant & Project Review</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              AI helps suggest career options, reviews project descriptions, and chats with you as your AI Coach. AI checked your project description. This is not an official certificate.
            </p>
          </div>

          <div className="bg-[#EAF2F5] rounded-xl p-4 border border-[#D5E3E8] space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#173B4A]">
              <Database className="w-4 h-4 text-[#19B8A5]" />
              <span>3. Data Storage & Demo Personas</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Your data is saved safely in your browser. Switch between demo personas using the top bar to test different student paths.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#D5E3E8] flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-[#101B2D]">Reset Demo Data</h4>
            <p className="text-xs text-slate-500">Restore default student profiles and tasks.</p>
          </div>
          <button
            onClick={() => {
              onResetData();
              onClose();
            }}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset All Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
