'use client';

import React, { Suspense, use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Calendar, MapPin } from 'lucide-react';
import { SEED_EVENTS } from '@/data/seedEvents';
import EventDetailsClient from '@/components/EventDetailsClient';
import { EventRecord } from '@/types';
import { isEventActive } from '@/lib/dateUtils';

interface EventPageProps {
  params: Promise<{ id: string }>;
}

function LoadingSpinner() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      <p className="text-sm font-semibold">Loading hackathon details...</p>
    </div>
  );
}

function EventDetailsContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFoundState, setNotFoundState] = useState<boolean>(false);

  useEffect(() => {
    const nowMs = Date.now();
    // 1. Check verified active seed events
    const seedMatch = SEED_EVENTS.find((e) => e.id === id);
    if (seedMatch && isEventActive(seedMatch, nowMs)) {
      setEvent(seedMatch);
      setLoading(false);
      return;
    }

    // 2. Check localStorage for live-discovered active events
    try {
      const stored = localStorage.getItem('eventroute_cached_live_events');
      if (stored) {
        const list: EventRecord[] = JSON.parse(stored);
        const match = list.find((e) => e.id === id);
        if (match && isEventActive(match, nowMs)) {
          setEvent(match);
          setLoading(false);
          return;
        }
      }
    } catch {
      // ignore
    }

    // 3. Fallback: Query live-events API
    fetch(`/api/live-events?id=${encodeURIComponent(id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.event && isEventActive(data.event, Date.now())) {
          setEvent(data.event);
        } else if (data.events && Array.isArray(data.events)) {
          const match = data.events.find((e: EventRecord) => e.id === id);
          if (match && isEventActive(match, Date.now())) {
            setEvent(match);
          } else {
            setNotFoundState(true);
          }
        } else {
          setNotFoundState(true);
        }
      })
      .catch(() => {
        setNotFoundState(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, event]);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (notFoundState || !event) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
          <Calendar className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-900">Hackathon Not Found</h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            This hackathon registration might have ended, or the URL identifier has expired. Explore active live hackathons across India.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Live Hackathons</span>
          </Link>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all"
          >
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Open Map Radar</span>
          </Link>
        </div>
      </div>
    );
  }

  return <EventDetailsClient event={event} />;
}

export default function EventDetailsPage({ params }: EventPageProps) {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EventDetailsContent params={params} />
    </Suspense>
  );
}
