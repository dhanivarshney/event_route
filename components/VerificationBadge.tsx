import React from 'react';
import { CheckCircle2, AlertTriangle, Sparkles, History } from 'lucide-react';
import { VerificationStatus } from '../types';

interface VerificationBadgeProps {
  status: VerificationStatus;
  lastVerifiedAt?: string;
  showTooltip?: boolean;
}

export default function VerificationBadge({
  status,
  lastVerifiedAt,
  showTooltip = true
}: VerificationBadgeProps) {
  switch (status) {
    case 'verified':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs"
          title={
            showTooltip && lastVerifiedAt
              ? `Source verified on ${new Date(lastVerifiedAt).toLocaleDateString()}`
              : 'Verified from official college website/host'
          }
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Verified Source</span>
        </span>
      );

    case 'needs_verification':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs"
          title="Listing compiled from community poster — verify details before traveling"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Needs Verification</span>
        </span>
      );

    case 'past':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
          <History className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>Past Event</span>
        </span>
      );

    case 'demo':
    default:
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs"
          title="Sample dataset item for prototype evaluation"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>Sample Demo</span>
        </span>
      );
  }
}
