import React from 'react';
import { Sparkles, Info } from 'lucide-react';

interface MatchScoreBadgeProps {
  score: number;
  reasons?: string[];
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

export default function MatchScoreBadge({
  score,
  reasons = [],
  size = 'md',
  showDetails = false
}: MatchScoreBadgeProps) {
  let badgeColor = 'bg-blue-50 text-blue-700 border-blue-200';
  let barColor = 'bg-blue-600';

  if (score >= 80) {
    badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';
    barColor = 'bg-emerald-600';
  } else if (score >= 60) {
    badgeColor = 'bg-indigo-50 text-indigo-800 border-indigo-200';
    barColor = 'bg-indigo-600';
  } else if (score >= 40) {
    badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
    barColor = 'bg-amber-600';
  } else {
    badgeColor = 'bg-slate-50 text-slate-700 border-slate-200';
    barColor = 'bg-slate-400';
  }

  return (
    <div className="inline-flex flex-col gap-1">
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold transition-transform duration-200 hover:scale-105 anim-scale-up ${badgeColor} ${
          size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base px-3 py-1.5' : 'text-xs'
        }`}
        title={`AI Match: ${score}% fit for your profile`}
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0 text-blue-600 animate-pulse" />
        <span>{score}% Match</span>
      </div>

      {showDetails && reasons.length > 0 && (
        <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5 text-slate-600">
          <div className="font-semibold text-slate-800 flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-blue-600" />
            <span>Why this matches your profile:</span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5">
            {reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
