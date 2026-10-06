import React from 'react';
import { 
  FileText, 
  Sparkles, 
  Layers, 
  Download, 
  CheckCircle2, 
  AlertCircle,
  FileEdit,
  Eye
} from 'lucide-react';
import { Badge } from './Common/Badge';

export const Header = ({
  backendConnected,
  onOpenInput,
  onOpenStructure,
  onOpenExport,
  onAnalyze,
  isAnalyzing,
  activeMobileTab,
  setActiveMobileTab,
  pendingCount,
  acceptedCount
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Product Name */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              O
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight text-lg">OFA</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Optimize For ATS
                </span>
                <Badge variant="default" size="xs">Phase 1</Badge>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Targeted single-line ATS tailoring • Zero format breakage
              </p>
            </div>
          </div>

          {/* Action Center */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Backend status indicator */}
            <div 
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-slate-50 border border-slate-200 text-slate-600"
              title={backendConnected ? 'Backend server connected' : 'Backend offline or connecting'}
            >
              <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`} />
              <span className="text-[11px] font-medium">{backendConnected ? 'API Connected' : 'Connecting API'}</span>
            </div>

            {/* Analyze Button */}
            <button
              onClick={onAnalyze}
              disabled={isAnalyzing}
              aria-label="Analyze"
              className={`inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium transition shadow-xs ${
                isAnalyzing ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'text-slate-400' : 'text-purple-600'}`} />
              <span className="hidden sm:inline">{isAnalyzing ? 'Analyzing...' : 'Analyze'}</span>
            </button>

            {/* Input Drawer Trigger */}
            <button
              onClick={onOpenInput}
              aria-label="Job & Resume"
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium transition shadow-xs"
            >
              <FileEdit className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden sm:inline">Job & Resume</span>
            </button>

            {/* Structure Inspector Trigger */}
            <button
              onClick={onOpenStructure}
              aria-label="Structure"
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium transition shadow-xs"
            >
              <Layers className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Structure</span>
            </button>

            {/* Export Button */}
            <button
              onClick={onOpenExport}
              aria-label="Export"
              className="inline-flex items-center gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-medium transition shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="lg:hidden flex border-t border-slate-200 py-2 gap-2">
          <button
            onClick={() => setActiveMobileTab('recommendations')}
            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-2 transition ${
              activeMobileTab === 'recommendations'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Recommendations ({pendingCount})</span>
          </button>
          <button
            onClick={() => setActiveMobileTab('preview')}
            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-2 transition ${
              activeMobileTab === 'preview'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live A4 Resume ({acceptedCount} tailored)</span>
          </button>
        </div>
      </div>
    </header>
  );
};

