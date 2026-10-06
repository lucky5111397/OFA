import React from 'react';
import { Target, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react';
import { Badge } from '../Common/Badge';

export const MatchScoreCard = ({ scoreData, acceptedCount, totalCount }) => {
  const dynamicScore = Math.min(100, scoreData.score + (acceptedCount * 5));

  const getScoreColor = (val) => {
    if (val >= 85) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (val >= 70) return 'text-blue-600 bg-blue-50 border-blue-200';
    return 'text-amber-600 bg-amber-50 border-amber-200';
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            ATS Match Score
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-0.5">
            {scoreData.verdict}
          </h3>
        </div>
        <div className={`px-2.5 py-1 rounded-lg border font-bold text-sm ${getScoreColor(dynamicScore)}`}>
          {dynamicScore}%
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 rounded-full h-2 mb-3 overflow-hidden">
        <div 
          className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
          style={{ width: `${dynamicScore}%` }}
        />
      </div>

      <p className="text-xs text-slate-600 leading-relaxed mb-3">
        {scoreData.verdictDescription}
      </p>

      {/* Mini metric breakdown */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px]">
        <div className="text-center p-1.5 rounded bg-slate-50">
          <span className="text-slate-400 block text-[10px]">Tailored</span>
          <span className="font-semibold text-slate-800">{acceptedCount} / {totalCount}</span>
        </div>
        <div className="text-center p-1.5 rounded bg-slate-50">
          <span className="text-slate-400 block text-[10px]">Readability</span>
          <span className="font-semibold text-emerald-600">Optimal</span>
        </div>
        <div className="text-center p-1.5 rounded bg-slate-50">
          <span className="text-slate-400 block text-[10px]">Format</span>
          <span className="font-semibold text-blue-600">Single-Col</span>
        </div>
      </div>
    </div>
  );
};

