import React, { useState } from 'react';
import { AppView } from './types';
import { LiveSpace } from './components/LiveSpace';
import { IntelligenceHub } from './components/IntelligenceHub';
import { CreativeStudio } from './components/CreativeStudio';
import { MultimodalLab } from './components/MultimodalLab';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.LIVE_CONVERSATION);

  const renderView = () => {
    switch (view) {
      case AppView.LIVE_CONVERSATION: return <LiveSpace />;
      case AppView.INTELLIGENCE_HUB: return <IntelligenceHub />;
      case AppView.CREATIVE_STUDIO: return <CreativeStudio />;
      case AppView.MULTIMODAL_LAB: return <MultimodalLab />;
      default: return <LiveSpace />;
    }
  };

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-200 flex overflow-hidden selection:bg-indigo-500/30">
      {/* Sidebar */}
      <nav className="w-20 lg:w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between p-4 transition-all duration-300">
        <div className="space-y-8">
           <div className="flex items-center gap-3 px-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">G</div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 hidden lg:block">Omniverse</span>
           </div>
           
           <div className="space-y-2">
              <NavItem 
                active={view === AppView.LIVE_CONVERSATION} 
                onClick={() => setView(AppView.LIVE_CONVERSATION)} 
                icon="🎙️" 
                label="Live API" 
              />
              <NavItem 
                active={view === AppView.INTELLIGENCE_HUB} 
                onClick={() => setView(AppView.INTELLIGENCE_HUB)} 
                icon="🧠" 
                label="Intelligence Hub" 
              />
              <NavItem 
                active={view === AppView.CREATIVE_STUDIO} 
                onClick={() => setView(AppView.CREATIVE_STUDIO)} 
                icon="🎨" 
                label="Creative Studio" 
              />
              <NavItem 
                active={view === AppView.MULTIMODAL_LAB} 
                onClick={() => setView(AppView.MULTIMODAL_LAB)} 
                icon="👁️" 
                label="Multimodal Lab" 
              />
           </div>
        </div>

        <div className="px-2 hidden lg:block">
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                <p className="text-xs text-slate-400">Powered by Gemini 2.5 & 3.0</p>
            </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 lg:p-6 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-96 bg-indigo-900/10 blur-[100px] pointer-events-none rounded-full transform -translate-y-1/2"></div>
        {renderView()}
      </main>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean, onClick: () => void, icon: string, label: string }> = ({ active, onClick, icon, label }) => (
    <button 
        onClick={onClick}
        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group ${
            active 
            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' 
            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
        }`}
    >
        <span className="text-xl group-hover:scale-110 transition-transform">{icon}</span>
        <span className="font-medium text-sm hidden lg:block">{label}</span>
    </button>
);

export default App;
