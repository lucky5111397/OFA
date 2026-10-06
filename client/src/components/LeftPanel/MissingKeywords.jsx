import React from 'react';
import { Tag, AlertTriangle } from 'lucide-react';
import { Badge } from '../Common/Badge';

export const MissingKeywords = ({ missingKeywords }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-blue-600" />
          <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
            Missing Keywords from Job Post
          </h4>
        </div>
        <span className="text-[11px] text-slate-400 font-medium">
          {missingKeywords.length} identified
        </span>
      </div>

      <p className="text-[11px] text-slate-500 mb-3">
        ATS scanners search for exact matches. Accepting recommendations below will integrate these terms naturally.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {missingKeywords.map((item, idx) => {
          const isCritical = item.importance === 'Critical';
          return (
            <span
              key={idx}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs border font-medium transition ${
                isCritical
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {isCritical && <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />}
              <span>{item.name}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

