import React from 'react';

export const FilterBar = ({ 
  currentFilter, 
  onFilterChange,
  currentImpactFilter = 'all',
  onImpactFilterChange,
  counts,
  impactCounts
}) => {
  const statusTabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'accepted', label: 'Accepted', count: counts.accepted },
    { id: 'rejected', label: 'Rejected', count: counts.rejected }
  ];

  const impactTabs = [
    { id: 'all', label: 'All', count: impactCounts?.all || 0 },
    { id: 'high', label: 'High', count: impactCounts?.high || 0 },
    { id: 'medium', label: 'Medium', count: impactCounts?.medium || 0 },
    { id: 'low', label: 'Low', count: impactCounts?.low || 0 }
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-lg text-xs font-medium">
        {statusTabs.map((tab) => {
          const isActive = currentFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onFilterChange(tab.id)}
              className={`flex-1 py-1 px-2 rounded-md transition text-center flex items-center justify-center gap-1.5 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/40'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                isActive ? 'bg-slate-100 text-slate-800' : 'bg-slate-300/50 text-slate-600'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>
      
      {onImpactFilterChange && impactCounts && (
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-lg text-xs font-medium">
          {impactTabs.map((tab) => {
            const isActive = currentImpactFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onImpactFilterChange(tab.id)}
                className={`flex-1 py-1 px-2 rounded-md transition text-center flex items-center justify-center gap-1.5 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/40'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isActive ? 'bg-slate-100 text-slate-800' : 'bg-slate-300/50 text-slate-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

