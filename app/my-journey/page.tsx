'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookmarkCheck,
  Calendar,
  AlertTriangle,
  Download,
  Trash2,
  ExternalLink,
  Users,
  Compass,
  ArrowRight,
  ShieldAlert,
  Clock,
  Car
} from 'lucide-react';
import { storageAdapter } from '@/lib/storage';
import { SEED_EVENTS } from '@/data/seedEvents';
import { EventRecord, SavedEventItem, SavedEventStatus } from '@/types';
import { detectScheduleClashes } from '@/lib/clashDetector';
import { formatDateTime, formatDateOnly, generateICalendarEvent, filterActiveEvents } from '@/lib/dateUtils';
import VerificationBadge from '@/components/VerificationBadge';
import { useLiveEvents } from '@/lib/liveEventsClient';

export default function MyJourneyDashboard() {
  const [savedItems, setSavedItems] = useState<SavedEventItem[]>([]);
  const [userSquadNotes, setUserSquadNotes] = useState<{ [id: string]: string }>({});
  const { events: liveEvents } = useLiveEvents(undefined, 'all');
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const update = () => {
      setSavedItems(storageAdapter.getSavedEvents());
    };
    update();
    window.addEventListener('eventroute_saved_events_updated', update);
    return () => window.removeEventListener('eventroute_saved_events_updated', update);
  }, []);

  const pool = liveEvents.length > 0 ? liveEvents : SEED_EVENTS;
  const activePool = nowMs !== null ? filterActiveEvents(pool, nowMs) : pool;

  const savedEvents: { item: SavedEventItem; event: EventRecord }[] = savedItems
    .map((item) => {
      const found = activePool.find((e) => e.id === item.eventId);
      return found ? { item, event: found } : null;
    })
    .filter((entry): entry is { item: SavedEventItem; event: EventRecord } => entry !== null);

  const rawEventsList = savedEvents.map((se) => se.event);
  const clashes = nowMs !== null ? detectScheduleClashes(rawEventsList, nowMs) : [];

  const handleUpdateStatus = (eventId: string, newStatus: SavedEventStatus) => {
    storageAdapter.saveEvent(eventId, newStatus);
  };

  const handleRemove = (eventId: string) => {
    storageAdapter.removeSavedEvent(eventId);
  };

  const handleExportAllCalendar = () => {
    if (savedEvents.length === 0) return;
    // Export first or bundle
    const first = savedEvents[0].event;
    const icsContent = generateICalendarEvent({
      title: first.title,
      description: first.description,
      venueName: first.venueName,
      address: first.address,
      startAt: first.startAt,
      endAt: first.endAt,
      url: first.registrationUrl
    });

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `eventroute-${first.slug}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 anim-slide-up">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-1">
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>Personal Student Portfolio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Event Journey & Schedule Planner
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage your saved opportunities, detect back-to-back transit clashes, and export calendar invites.
          </p>
        </div>

        {savedEvents.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('eventroute_saved_events');
                  window.dispatchEvent(new Event('eventroute_saved_events_updated'));
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-all"
              title="Remove all saved events and reset to clean state"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All ({savedEvents.length})</span>
            </button>

            <button
              onClick={handleExportAllCalendar}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
            >
              <Download className="w-4 h-4 text-blue-400" />
              <span>Export Calendar (.ICS)</span>
            </button>
          </div>
        )}
      </div>

      {/* Clash Alerts Banner if clashes detected */}
      {clashes.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Smart Clash Detector: {clashes.length} Schedule Conflicts Detected</span>
          </div>
          <div className="space-y-2">
            {clashes.map((clash, idx) => (
              <div
                key={idx}
                className="p-3 bg-white/90 rounded-xl border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2"
              >
                <span className="font-bold shrink-0">
                  {clash.severity === 'high' ? '⚠️ High Conflict:' : 'ℹ️ Notice:'}
                </span>
                <span>{clash.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Events List */}
      {savedEvents.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Your journey is currently empty</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            You haven’t bookmarked any events yet. Browse our verified hackathons and workshops across NCR colleges to start planning.
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
          >
            <span>Explore Events</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase px-1">
            <span>Saved Opportunities ({savedEvents.length})</span>
            <span>Status Pipeline</span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {savedEvents.map(({ item, event }, idx) => (
              <div
                key={event.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-md hover:border-blue-400 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5 anim-slide-up"
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                {/* Event info */}
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <VerificationBadge status={event.verificationStatus} />
                    <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      {event.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      Saved on {new Date(item.savedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <Link href={`/events/${event.id}`}>
                    <h3 className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors">
                      {event.title}
                    </h3>
                  </Link>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span>📍 {event.collegeName} ({event.city})</span>
                    <span>📅 {formatDateTime(event.startAt)}</span>
                    <span className="text-rose-600 font-semibold">
                      Reg Deadline: {formatDateOnly(event.registrationDeadline)}
                    </span>
                  </div>
                </div>

                {/* Pipeline Status Selector & Actions */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {/* Status Dropdown */}
                  <div className="flex flex-col">
                    <label htmlFor={`status-select-${event.id}`} className="text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                      Stage:
                    </label>
                    <select
                      id={`status-select-${event.id}`}
                      value={item.status}
                      onChange={(e) =>
                        handleUpdateStatus(event.id, e.target.value as SavedEventStatus)
                      }
                      className="text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="interested">Interested</option>
                      <option value="planning">Planning Journey</option>
                      <option value="registered">Registered</option>
                      <option value="attended">Attended</option>
                    </select>
                  </div>

                  {/* Plan route */}
                  <Link
                    href={`/planner?eventId=${event.id}`}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition-colors inline-flex items-center gap-1"
                  >
                    <Car className="w-3.5 h-3.5" />
                    <span>Plan Route</span>
                  </Link>

                  {/* Official register link */}
                  <a
                    href={event.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors inline-flex items-center gap-1 shadow-2xs"
                  >
                    <span>Register</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  {/* Remove */}
                  <button
                    onClick={() => handleRemove(event.id)}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors"
                    title="Remove from saved"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
