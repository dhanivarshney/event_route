'use client';

/**
 * liveEventsClient.ts
 * Shared client-side cache helper and React hook for live EventRoute events.
 * Used by: events/page.tsx, explore/page.tsx, planner/page.tsx,
 *          feasibility/page.tsx, compare/page.tsx, my-journey/page.tsx,
 *          ComparisonDrawer.tsx, profile/page.tsx
 */

import { useEffect, useState } from 'react';
import { EventRecord } from '../types';
import { SEED_EVENTS } from '../data/seedEvents';
import { filterActiveEvents } from './dateUtils';

const CACHE_KEY = 'eventroute_cached_live_events';
const CACHE_TS_KEY = 'eventroute_cached_live_events_ts';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/** Read cached events from localStorage. Returns [] if stale or missing. */
export function getCachedLiveEvents(): EventRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const ts = Number(localStorage.getItem(CACHE_TS_KEY) || '0');
    if (Date.now() - ts > CACHE_TTL_MS) return [];
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed: EventRecord[] = JSON.parse(raw);
    return filterActiveEvents(parsed, Date.now());
  } catch {
    return [];
  }
}

/** Returns active cached events (non-expired), or falls back to SEED_EVENTS. */
export function getCachedActiveLiveEvents(): EventRecord[] {
  if (typeof window === 'undefined') return SEED_EVENTS;
  const cached = getCachedLiveEvents();
  if (cached.length > 0) return cached;
  return filterActiveEvents(SEED_EVENTS, Date.now());
}

/** Persist fetched events to localStorage with timestamp. */
function setCacheEvents(events: EventRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(events));
    localStorage.setItem(CACHE_TS_KEY, String(Date.now()));
  } catch {}
}

/**
 * Fetch live events from /api/live-events, cache them, and return active ones.
 * @param city  Optional city name for regional filtering (omit or 'all' for all-India).
 * @param scope 'all' returns all-India events; default is regional.
 */
export async function fetchAndCacheLiveEvents(
  city?: string,
  scope?: 'all'
): Promise<EventRecord[]> {
  try {
    const params = new URLSearchParams();
    if (scope === 'all') {
      params.set('scope', 'all');
    } else if (city) {
      params.set('city', city);
    }
    const url = `/api/live-events${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    const events: EventRecord[] = data.events || [];
    const active = filterActiveEvents(events, Date.now());
    if (active.length > 0) {
      setCacheEvents(active);
    }
    return active;
  } catch (err) {
    console.warn('[liveEventsClient] fetch failed, using cache/seed fallback:', err);
    return getCachedActiveLiveEvents();
  }
}

/**
 * React hook: fetches live events for a city (or all-India) on mount.
 * Falls back to cached data while loading; falls back to SEED_EVENTS if all fails.
 */
export function useLiveEvents(
  city?: string,
  scope?: 'all'
): { events: EventRecord[]; loading: boolean; error: string | null } {
  const [events, setEvents] = useState<EventRecord[]>(SEED_EVENTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedActiveLiveEvents();
    if (cached.length > 0) {
      setEvents(cached);
    }

    fetchAndCacheLiveEvents(city, scope)
      .then((result) => {
        if (!cancelled) {
          setEvents(result.length > 0 ? result : filterActiveEvents(SEED_EVENTS));
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load events');
          setEvents(filterActiveEvents(SEED_EVENTS));
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [city, scope]);

  return { events, loading, error };
}
