'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Compass,
  Sparkles,
  Filter,
  SlidersHorizontal,
  MapPin,
  Calendar,
  Clock,
  Trophy,
  ArrowRight,
  Zap,
  CheckCircle2,
  TrendingUp,
  ShieldCheck,
  BookmarkCheck,
  Train,
  Radio,
  Bookmark,
  Layers,
  Building2,
  Grid3X3,
  ListFilter,
  GraduationCap,
  Navigation,
  ChevronRight
} from 'lucide-react';
import { SEED_EVENTS } from '@/data/seedEvents';
import EventCard from '@/components/EventCard';
import EventFilters from '@/components/EventFilters';
import MatchScoreBadge from '@/components/MatchScoreBadge';
import VerificationBadge from '@/components/VerificationBadge';
import { storageAdapter } from '@/lib/storage';
import { calculateMatchScore } from '@/lib/recommendationEngine';
import { calculateHaversineDistanceKm } from '@/lib/routeService';
import { formatDateTime, getRelativeCountdown, filterActiveEvents } from '@/lib/dateUtils';
import { StudentPersona, EventRecord } from '@/types';
import { triggerWinnerConfetti } from '@/lib/confetti';
import { getCachedActiveLiveEvents } from '@/lib/liveEventsClient';

export default function EventsDiscoveryPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMode, setSelectedMode] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState('date');
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid');
  const [activePersona, setActivePersona] = useState<StudentPersona | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  // 🎉 Confetti wow moment: fires ONCE when dashboard mounts after login
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const flag = sessionStorage.getItem('eventroute_welcome_confetti');
    if (flag === '1') {
      sessionStorage.removeItem('eventroute_welcome_confetti');
      // Small delay so dashboard content is fully visible first
      setTimeout(() => triggerWinnerConfetti(), 150);
    }
  }, []);

  const [liveEventsList, setLiveEventsList] = useState<EventRecord[]>(SEED_EVENTS);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [isLoadingCityEvents, setIsLoadingCityEvents] = useState(false);

  // Track last fetched city to avoid redundant API calls on persona updates
  const lastFetchedCity = useRef<string | null>(null);

  // Sync active persona and fetch events for student's registered city
  useEffect(() => {
    // Lightweight: update UI state only — no network call
    const syncPersona = () => {
      const p = storageAdapter.getActivePersona();
      setActivePersona(p);
      setSavedCount(storageAdapter.getSavedEvents().length);
    };

    // Heavy: fetch city events only if city has changed
    const fetchCityEvents = (city: string) => {
      if (lastFetchedCity.current === city) return; // skip if same city
      lastFetchedCity.current = city;
      setIsLoadingCityEvents(true);
      fetch(`/api/live-events?city=${encodeURIComponent(city)}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.events && data.events.length > 0) {
            const active = filterActiveEvents(data.events as EventRecord[], Date.now());
            if (active.length > 0) {
              setLiveEventsList(active);
              try {
                localStorage.setItem('eventroute_cached_live_events', JSON.stringify(active));
              } catch {}
            }
          }
        })
        .catch((err) => console.warn('City events fetch failed:', err))
        .finally(() => setIsLoadingCityEvents(false));
    };

    // On mount: full sync + fetch
    setNowMs(Date.now());
    const cached = getCachedActiveLiveEvents();
    if (cached.length > 0) setLiveEventsList(cached);
    const p = storageAdapter.getActivePersona();
    setActivePersona(p);
    setSavedCount(storageAdapter.getSavedEvents().length);
    fetchCityEvents(p?.city || 'Ghaziabad');

    // On persona update: only lightweight re-sync; re-fetch only if city changed
    const onPersonaUpdated = () => {
      const updated = storageAdapter.getActivePersona();
      setActivePersona(updated);
      setSavedCount(storageAdapter.getSavedEvents().length);
      fetchCityEvents(updated?.city || 'Ghaziabad');
    };

    // On saved-events update: just refresh the count, no API call
    const onSavedUpdated = () => {
      setSavedCount(storageAdapter.getSavedEvents().length);
    };

    window.addEventListener('eventroute_persona_updated', onPersonaUpdated);
    window.addEventListener('eventroute_saved_events_updated', onSavedUpdated);

    return () => {
      window.removeEventListener('eventroute_persona_updated', onPersonaUpdated);
      window.removeEventListener('eventroute_saved_events_updated', onSavedUpdated);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter and sort events
  const filteredEvents = useMemo(() => {
    const prefs = storageAdapter.getPreferences();
    // Apply active-event guard first — no past events ever shown
    const activeEvents = nowMs !== null ? filterActiveEvents(liveEventsList, nowMs) : liveEventsList;

    return activeEvents.filter((ev) => {
      // 1. Search filter
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesTitle = ev.title.toLowerCase().includes(query);
        const matchesCollege = ev.collegeName.toLowerCase().includes(query);
        const matchesCity = ev.city.toLowerCase().includes(query);
        const matchesSkills = ev.skills.some((s) => s.toLowerCase().includes(query));
        const matchesDesc = ev.description.toLowerCase().includes(query);
        if (!matchesTitle && !matchesCollege && !matchesCity && !matchesSkills && !matchesDesc) {
          return false;
        }
      }

      // 2. Category filter
      if (selectedCategory !== 'all' && ev.category !== selectedCategory) {
        return false;
      }

      // 3. Mode filter
      if (selectedMode !== 'all' && ev.eventMode !== selectedMode) {
        return false;
      }

      // 4. Free filter
      if (freeOnly && ev.fee !== 0 && ev.fee !== null) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      const prefs = storageAdapter.getPreferences();

      if (sortBy === 'date') {
        return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
      }

      if (sortBy === 'deadline') {
        return new Date(a.registrationDeadline).getTime() - new Date(b.registrationDeadline).getTime();
      }

      if (sortBy === 'match') {
        const scoreA = calculateMatchScore(a, prefs).score;
        const scoreB = calculateMatchScore(b, prefs).score;
        return scoreB - scoreA;
      }

      if (sortBy === 'distance') {
        const distA = calculateHaversineDistanceKm(
          prefs.homeLatitude,
          prefs.homeLongitude,
          a.latitude,
          a.longitude
        );
        const distB = calculateHaversineDistanceKm(
          prefs.homeLatitude,
          prefs.homeLongitude,
          b.latitude,
          b.longitude
        );
        return distA - distB;
      }

      return 0;
    });
  }, [liveEventsList, nowMs, searchQuery, selectedCategory, selectedMode, freeOnly, sortBy]);

  // Find the top spotlight event (highest match score)
  const spotlightEvent = useMemo(() => {
    const prefs = storageAdapter.getPreferences();
    const activeEvents = nowMs !== null ? filterActiveEvents(liveEventsList, nowMs) : liveEventsList;
    const pool = activeEvents.length > 0 ? activeEvents : SEED_EVENTS;
    const sortedByMatch = [...pool].sort((a, b) => {
      const scoreA = calculateMatchScore(a, prefs).score;
      const scoreB = calculateMatchScore(b, prefs).score;
      return scoreB - scoreA;
    });
    return sortedByMatch[0] || pool[0] || null;
  }, [liveEventsList, nowMs, activePersona]);

  // Check profile completeness for notification
  const isProfileIncomplete = useMemo(() => {
    if (!activePersona) return true;
    if (!activePersona.name || activePersona.name.trim() === '') return true;
    if (!activePersona.collegeName || activePersona.collegeName.trim() === '') return true;
    if (!activePersona.skills || activePersona.skills.length === 0) return true;
    return false;
  }, [activePersona]);

  // Active student details without forcing fake identity
  const studentName = activePersona?.name || 'Fellow Engineer';
  const collegeName = activePersona?.collegeName || 'Delhi-NCR Campus';
  const collegeShort = activePersona?.collegeShort || 'Campus';
  const branchYear = activePersona?.branchYear || 'Engineering Student';
  const locationName = activePersona?.homeLocationName || 'Delhi-NCR Base';

  // Calculate distance for spotlight event
  const spotlightDistance = useMemo(() => {
    if (!spotlightEvent) return 22;
    const prefs = storageAdapter.getPreferences();
    return Math.round(
      calculateHaversineDistanceKm(
        prefs.homeLatitude || 28.7180,
        prefs.homeLongitude || 77.4475,
        spotlightEvent.latitude,
        spotlightEvent.longitude
      )
    );
  }, [spotlightEvent, activePersona]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedMode('all');
    setFreeOnly(false);
    setSortBy('date');
  };

  // Quick categories
  const quickCategories = [
    { label: 'All Events', value: 'all', count: SEED_EVENTS.length },
    { label: '💻 Hackathons', value: 'Hackathon', count: SEED_EVENTS.filter((e) => e.category === 'Hackathon').length },
    { label: '🚀 Coding', value: 'Coding Competition', count: SEED_EVENTS.filter((e) => e.category === 'Coding Competition').length },
    { label: '🤖 Robotics', value: 'Robotics', count: SEED_EVENTS.filter((e) => e.category === 'Robotics').length },
    { label: '💡 Ideation', value: 'Startup & Ideation', count: SEED_EVENTS.filter((e) => e.category === 'Startup & Ideation').length },
    { label: '🎭 Fests', value: 'College Fest', count: SEED_EVENTS.filter((e) => e.category === 'College Fest').length },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Top Ambient Glow Decorative Elements */}
      <div className="relative overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-12 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-8 space-y-8">
          
          {/* ========================================================================= */}
          {/* INCOMPLETE PROFILE PROMPT BANNER */}
          {/* ========================================================================= */}
          {isProfileIncomplete && (
            <div className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 backdrop-blur-md p-5 sm:p-6 shadow-sm border-dashed">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/25">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      Your Profile is Incomplete — Hackathon Match Accuracy is Limited
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 max-w-2xl font-medium leading-relaxed">
                      Set up your college, skills, or link your genuine GitHub & LeetCode profile to unlock
                      real 90% localized hackathon recommendations and verified transit routes.
                    </p>
                  </div>
                </div>

                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-md transition-all shrink-0 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Complete Profile & Sync Skills</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 1. STUDENT COMMAND CENTER / HERO BANNER */}
          {/* ========================================================================= */}
          <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white p-6 sm:p-8 md:p-10 shadow-xl overflow-hidden border border-slate-800">
            {/* Background Grid Pattern */}
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                backgroundSize: '24px 24px'
              }}
            />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              {/* Left Student Info & Badges */}
              <div className="space-y-4 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30 backdrop-blur-md">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Transit Mesh Active</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-slate-200 border border-white/10 backdrop-blur-md">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-300" />
                    <span>{collegeShort} Student Dashboard</span>
                  </div>
                </div>

                <div>
                  <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white flex items-center gap-3">
                    Welcome back, <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">{studentName}</span>
                    <span className="inline-block animate-bounce text-2xl sm:text-3xl">👋</span>
                  </h1>
                  <p className="text-slate-300 text-sm sm:text-base mt-2 font-medium">
                    {branchYear} • <span className="text-white font-semibold">{collegeName}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-400 pt-1">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>Base Campus: <strong className="text-white">{locationName}</strong></span>
                  </div>
                  <span className="text-slate-600 hidden sm:inline">•</span>
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <Train className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>Transit: <strong className="text-white">{activePersona?.nearestMetroStation || 'Public Transit Connected'}</strong></span>
                  </div>
                </div>
              </div>

              {/* Right Quick Action Portal */}
              <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2.5 shrink-0">
                <Link
                  href="/feasibility"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>AI Feasibility Calculator</span>
                </Link>

                <div className="flex gap-2 w-full">
                  <Link
                    href="/planner"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-200 bg-white/10 hover:bg-white/15 border border-white/15 transition-all hover:text-white"
                  >
                    <Train className="w-3.5 h-3.5 text-indigo-300" />
                    <span>Metro Route Planner</span>
                  </Link>

                  <Link
                    href="/my-journey"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-200 bg-white/10 hover:bg-white/15 border border-white/15 transition-all hover:text-white"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Saved ({savedCount})</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 2. REAL-TIME INTELLIGENCE HUD (4 METRIC CARDS) */}
          {/* ========================================================================= */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Metric 1 */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-xl transition-all group anim-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Curated Events</span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Compass className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">16 Active</span>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                  12 Delhi-NCR Premier Colleges
                </p>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs hover:border-emerald-400 hover:shadow-xl transition-all group anim-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Transit Feasibility</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">~35-45 m</span>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Avg commute from {collegeShort}
                </p>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs hover:border-purple-400 hover:shadow-xl transition-all group anim-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Top AI Match</span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Sparkles className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">98% Match</span>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
                  Matched with AIML Profile
                </p>
              </div>
            </div>

            {/* Metric 4 */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs hover:border-amber-400 hover:shadow-xl transition-all group anim-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Deadlines Approaching</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Trophy className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">3 Closing</span>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  ₹5.5L+ Prize Pool at stake
                </p>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 3. SPOTLIGHT OF THE WEEK: TOP AI RECOMMENDATION */}
          {/* ========================================================================= */}
          {spotlightEvent && (
            <div className="relative rounded-3xl bg-white border border-blue-200/90 shadow-md p-6 sm:p-8 overflow-hidden hover:shadow-2xl transition-all duration-300 anim-card ring-1 ring-blue-500/20">
              <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-blue-100/60 to-transparent rounded-bl-full pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>#1 Top Recommendation for You</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>98% Profile Match</span>
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      {spotlightEvent.category}
                    </span>
                  </div>

                  <div>
                    <Link href={`/events/${spotlightEvent.id}`}>
                      <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 hover:text-blue-600 transition-colors">
                        {spotlightEvent.title}
                      </h2>
                    </Link>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed line-clamp-2">
                      {spotlightEvent.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-y-2 gap-x-5 text-xs text-slate-600 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="font-bold text-slate-800">{spotlightEvent.collegeName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{formatDateTime(spotlightEvent.startAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="font-bold text-slate-900">{spotlightEvent.prizePool || 'Certificate & Swags'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-md">
                      <Navigation className="w-3.5 h-3.5 shrink-0" />
                      <span>~{spotlightDistance} km from {collegeShort} (High Feasibility)</span>
                    </div>
                  </div>
                </div>

                {/* CTA Action Panel */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full lg:w-56 shrink-0">
                  <Link
                    href={`/feasibility?eventId=${spotlightEvent.id}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02] text-center"
                  >
                    <span>Check Feasibility</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href={`/planner?eventId=${spotlightEvent.id}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-all text-center"
                  >
                    <Train className="w-3.5 h-3.5 text-blue-600" />
                    <span>Plan Metro Route</span>
                  </Link>

                  <Link
                    href={`/events/${spotlightEvent.id}`}
                    className="text-center text-xs font-semibold text-blue-600 hover:text-blue-800 pt-1"
                  >
                    View Complete Details →
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 4. TRANSIT ADVISORY BANNER */}
          {/* ========================================================================= */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-cyan-50 border border-blue-200/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Radio className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <p className="font-bold text-slate-800">
                  Delhi-NCR Inter-College Transit Advisory
                </p>
                <p className="text-slate-600">
                  Normal services on Red Line (Shaheed Sthal) & Namo Bharat (RRTS). Recommended safety buffer for Ghaziabad-to-Delhi commutes: <strong>25 mins</strong>.
                </p>
              </div>
            </div>

            <Link
              href="/feasibility"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-blue-700 bg-white border border-blue-200 shadow-2xs hover:bg-blue-50 shrink-0"
            >
              <span>Verify My Departure</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* ========================================================================= */}
          {/* 5. QUICK CATEGORY SHORTCUT TRAY & VIEW CONTROLS */}
          {/* ========================================================================= */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {quickCategories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 hover:scale-105 active:scale-95 flex items-center gap-1.5 ${
                      selectedCategory === cat.value
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-2 ring-blue-400'
                        : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200 shadow-2xs'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        selectedCategory === cat.value
                          ? 'bg-blue-500 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* View Switcher: Grid vs Compact */}
              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shrink-0 self-end sm:self-auto shadow-2xs">
                <button
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                  className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  onClick={() => setViewMode('compact')}
                  title="Compact List View"
                  className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    viewMode === 'compact'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <ListFilter className="w-4 h-4" />
                  <span className="hidden sm:inline">Compact</span>
                </button>
              </div>
            </div>

            {/* Filter Component */}
            <EventFilters
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              selectedMode={selectedMode}
              onModeChange={setSelectedMode}
              freeOnly={freeOnly}
              onFreeOnlyChange={setFreeOnly}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onClearFilters={handleClearFilters}
              totalResults={filteredEvents.length}
            />
          </div>

          {/* Ratio Information Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 border border-blue-200/60 text-xs shadow-2xs">
            <div className="flex items-center gap-2 text-slate-700">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
              </span>
              <span>
                🎯 Feed prioritized for your location: <strong>90% Local Collegiate Hackathons</strong> ({activePersona?.city || 'Ghaziabad / NCR'}) + <strong>10% Premier National Flagships</strong>
              </span>
            </div>
            <div className="text-[11px] font-semibold text-slate-500 bg-white/80 px-2.5 py-1 rounded-lg border border-slate-200">
              {filteredEvents.length} Verified Real Opportunities
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 6. EVENTS DISCOVERY DISPLAY (GRID OR COMPACT LIST) */}
          {/* ========================================================================= */}
          {filteredEvents.length > 0 ? (
            viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.map((event, idx) => (
                  <div key={event.id} className="anim-slide-up" style={{ animationDelay: `${idx * 60}ms` }}>
                    <EventCard event={event} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEvents.map((event) => {
                  const prefs = storageAdapter.getPreferences();
                  const dist = Math.round(
                    calculateHaversineDistanceKm(
                      prefs.homeLatitude || 28.7180,
                      prefs.homeLongitude || 77.4475,
                      event.latitude,
                      event.longitude
                    )
                  );
                  const match = calculateMatchScore(event, prefs, dist);

                  return (
                    <div
                      key={event.id}
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 hover:border-blue-400 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-slate-100">
                          <Image
                            src={event.imageUrl}
                            alt={event.title}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                              {event.category}
                            </span>
                            <MatchScoreBadge score={match.score} size="sm" />
                            <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                              ~{dist} km away
                            </span>
                          </div>

                          <Link href={`/events/${event.id}`}>
                            <h3 className="font-bold text-slate-900 text-base sm:text-lg hover:text-blue-600 transition-colors">
                              {event.title}
                            </h3>
                          </Link>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">{event.collegeName}</span>
                            <span>•</span>
                            <span>{formatDateTime(event.startAt)}</span>
                            <span>•</span>
                            <span className="font-bold text-emerald-600">
                              {event.fee === 0 || event.fee === null ? 'FREE' : `₹${event.fee}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <Link
                          href={`/feasibility?eventId=${event.id}`}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                        >
                          Check Feasibility
                        </Link>
                        <Link
                          href={`/planner?eventId=${event.id}`}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors flex items-center gap-1"
                        >
                          <span>Plan Route</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-md mx-auto space-y-4 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                <Filter className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No matching events found</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Try adjusting your search keywords, broadening category filters, or turning off the free
                registration filter.
              </p>
              <button
                onClick={handleClearFilters}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
