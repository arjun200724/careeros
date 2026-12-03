import React from 'react';
import { 
  LayoutDashboard, 
  Compass, 
  Cpu, 
  MapPin, 
  Award, 
  MessageSquareCode, 
  Settings,
  ShieldCheck,
  Zap
} from 'lucide-react';

export type WorkspaceTab = 'command' | 'discovery' | 'xray' | 'roadmap' | 'opportunities' | 'proof' | 'mentor';

interface SidebarProps {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  onOpenSettings: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onOpenSettings,
  isMobileOpen,
  setIsMobileOpen
}) => {
  const navItems = [
    { id: 'command', label: 'Home', icon: LayoutDashboard },
    { id: 'discovery', label: 'About Me & Jobs', icon: Compass },
    { id: 'xray', label: 'My Skills & Compare', icon: Cpu },
    { id: 'roadmap', label: 'My Plan', icon: MapPin },
    { id: 'opportunities', label: 'Opportunities', icon: Compass },
    { id: 'proof', label: 'My Projects & Resume', icon: Award },
    { id: 'mentor', label: 'AI Coach', icon: MessageSquareCode },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-72 bg-[#101B2D] text-white flex flex-col justify-between
        transform transition-transform duration-200 ease-in-out border-r border-[#173B4A]
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Brand Header */}
        <div className="p-6 border-b border-[#173B4A]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#19B8A5] to-[#173B4A] flex items-center justify-center shadow-lg shadow-[#19B8A5]/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight font-manrope text-white">CareerOS</h1>
              <p className="text-xs text-[#19B8A5] font-medium tracking-wide">Your Future. Decoded.</p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">Workspaces</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as WorkspaceTab);
                  setIsMobileOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-medium text-sm transition-all
                  ${isActive 
                    ? 'bg-[#19B8A5] text-[#101B2D] font-bold shadow-md shadow-[#19B8A5]/30' 
                    : 'text-slate-300 hover:bg-[#173B4A]/60 hover:text-white'}
                `}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#101B2D]' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer / Settings */}
        <div className="p-4 border-t border-[#173B4A] space-y-3">
          <div className="bg-[#173B4A]/40 rounded-xl p-3 border border-[#173B4A]">
            <div className="flex items-center gap-2 text-xs text-[#19B8A5] font-semibold mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>How scores are worked out</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Readiness & Twin calculations computed via documented local weights.
            </p>
          </div>

          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-300 bg-[#173B4A]/60 hover:bg-[#173B4A] hover:text-white transition-all border border-[#173B4A]"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            <span>Settings & How It Works</span>
          </button>
        </div>
      </aside>
    </>
  );
};
