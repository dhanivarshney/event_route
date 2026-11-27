'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Layers,
  X,
  Trash2,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Plus
} from 'lucide-react';
import { storageAdapter } from '@/lib/storage';
import { SEED_EVENTS } from '@/data/seedEvents';
import { EventRecord } from '@/types';
import VerificationBadge from '@/components/VerificationBadge';
import MatchScoreBadge from '@/components/MatchScoreBadge';
import { calculateMatchScore } from '@/lib/recommendationEngine';
import { calculateHaversineDistanceKm } from '@/lib/routeService';
import { formatDateOnly, formatDateTime, formatTimeOnly, filterActiveEvents } from '@/lib/dateUtils';
import { useLiveEvents } from '@/lib/liveEventsClient';

export default function ComparePage() {
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [preferences, setPreferences] = useState(storageAdapter.getPreferences());
  const { events: liveEvents } = useLiveEvents(undefined, 'all');
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const update = () => {
      setCompareIds(storageAdapter.getCompareIds());
      setPreferences(storageAdapter.getPreferences());
    };
    update();
    window.addEventListener('eventroute_compare_updated', update);
    return () => window.removeEventListener('eventroute_compare_updated', update);
  }, []);

  const pool = liveEvents.length > 0 ? liveEvents : SEED_EVENTS;
  const activePool = nowMs !== null ? filterActiveEvents(pool, nowMs) : pool;

  const selectedEvents: EventRecord[] = compareIds
    .map((id) => activePool.find((e) => e.id === id))
    .filter((e): e is EventRecord => e !== undefined);

  const handleRemove = (id: string) => {
    storageAdapter.toggleCompare(id);
  };

  const handleClear = () => {
    storageAdapter.clearCompare();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 anim-slide-up">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Opportunity Matrix</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Side-by-Side Event Comparison
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Compare dates, venues, registration fees, eligibility, and travel feasibility across selected events.
          </p>
        </div>

        {selectedEvents.length > 0 && (
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-xl transition-colors self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Comparison</span>
          </button>
        )}
      </div>

      {selectedEvents.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Layers className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No events selected for comparison</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Click the “Compare” button on any event card in the discovery dashboard or details page to add up to 3 events here.
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
          >
            <span>Browse Events</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="min-w-[800px] bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75">
                  <th className="p-4 sm:p-5 w-1/4 text-xs font-bold uppercase text-slate-500">
                    Feature Criteria
                  </th>
                  {selectedEvents.map((ev) => (
                    <th key={ev.id} className="p-4 sm:p-5 w-1/4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-blue-600 block">
                            {ev.category}
                          </span>
                          <h3 className="text-sm font-bold text-slate-900 line-clamp-2 mt-0.5">
                            {ev.title}
                          </h3>
                        </div>
                        <button
                          onClick={() => handleRemove(ev.id)}
                          className="text-slate-400 hover:text-rose-500 p-1 rounded-lg"
                          title="Remove"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                  {/* Fill empty column if fewer than 3 */}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <th key={idx} className="p-4 sm:p-5 w-1/4 align-middle text-center border-l border-slate-100">
                      <Link
                        href="/events"
                        className="inline-flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 hover:text-blue-600 hover:border-blue-300 transition-all"
                      >
                        <Plus className="w-6 h-6 mb-1" />
                        <span className="text-xs font-bold">Add Event</span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-xs [&>tr]:transition-colors [&>tr:hover]:bg-blue-50/30">
                {/* 1. Host College & City */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Host College & Venue
                  </td>
                  {selectedEvents.map((ev) => (
                    <td key={ev.id} className="p-4 sm:p-5 text-slate-800">
                      <div className="font-semibold">{ev.collegeName}</div>
                      <div className="text-slate-500 mt-0.5">{ev.venueName}, {ev.city}</div>
                    </td>
                  ))}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 2. AI Match Fit */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Profile Match Fit
                  </td>
                  {selectedEvents.map((ev) => {
                    const match = calculateMatchScore(ev, preferences);
                    return (
                      <td key={ev.id} className="p-4 sm:p-5">
                        <MatchScoreBadge score={match.score} size="md" />
                      </td>
                    );
                  })}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 3. Event Dates & Schedule */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Event Schedule
                  </td>
                  {selectedEvents.map((ev) => (
                    <td key={ev.id} className="p-4 sm:p-5 text-slate-800">
                      <div className="font-semibold">{formatDateOnly(ev.startAt)}</div>
                      <div className="text-slate-500 mt-0.5">{formatTimeOnly(ev.startAt)} to {formatTimeOnly(ev.endAt)}</div>
                    </td>
                  ))}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 4. Registration Deadline */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Registration Deadline
                  </td>
                  {selectedEvents.map((ev) => (
                    <td key={ev.id} className="p-4 sm:p-5 text-rose-600 font-semibold">
                      {formatDateTime(ev.registrationDeadline)}
                    </td>
                  ))}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 5. Distance & Transit Est */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Transit Distance & Feasibility
                  </td>
                  {selectedEvents.map((ev) => {
                    const dist = calculateHaversineDistanceKm(
                      preferences.homeLatitude,
                      preferences.homeLongitude,
                      ev.latitude,
                      ev.longitude
                    );
                    const transitMins = Math.round((dist * 1.35 * 60) / 28);
                    return (
                      <td key={ev.id} className="p-4 sm:p-5 text-slate-800">
                        {ev.eventMode === 'online' ? (
                          <span className="font-semibold text-emerald-600">Online — 0m travel</span>
                        ) : (
                          <div>
                            <span className="font-bold text-blue-700 block">
                              ~{Math.round(dist)} km away
                            </span>
                            <span className="text-slate-500 text-[11px] block mt-0.5">
                              ~{transitMins} min road travel
                            </span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 6. Registration Fee & Prizes */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Registration Fee & Prizes
                  </td>
                  {selectedEvents.map((ev) => (
                    <td key={ev.id} className="p-4 sm:p-5 text-slate-800">
                      <div className="font-bold text-emerald-600">
                        {ev.fee === 0 || ev.fee === null ? 'FREE' : `₹${ev.fee}`}
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">{ev.prizePool || 'Prizes TBD'}</div>
                    </td>
                  ))}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 7. Verification Status */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Intelligence Status
                  </td>
                  {selectedEvents.map((ev) => (
                    <td key={ev.id} className="p-4 sm:p-5">
                      <VerificationBadge status={ev.verificationStatus} />
                    </td>
                  ))}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>

                {/* 8. Action row */}
                <tr>
                  <td className="p-4 sm:p-5 font-bold text-slate-700 bg-slate-50/40">
                    Action
                  </td>
                  {selectedEvents.map((ev) => (
                    <td key={ev.id} className="p-4 sm:p-5">
                      <div className="flex flex-col gap-2">
                        <Link
                          href={`/planner?eventId=${ev.id}`}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-center transition-colors"
                        >
                          Plan Journey
                        </Link>
                        <Link
                          href={`/events/${ev.id}`}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-center transition-colors"
                        >
                          Full Details
                        </Link>
                      </div>
                    </td>
                  ))}
                  {Array.from({ length: 3 - selectedEvents.length }).map((_, idx) => (
                    <td key={idx} className="p-4 border-l border-slate-100" />
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
