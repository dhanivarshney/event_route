'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Calendar,
  MapPin,
  Clock,
  Building2,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Layers,
  ArrowRight,
  Share2,
  Trophy,
  Users,
  ShieldAlert,
  Compass,
  Check
} from 'lucide-react';
import VerificationBadge from '@/components/VerificationBadge';
import MatchScoreBadge from '@/components/MatchScoreBadge';
import FeasibilityWidget from '@/components/FeasibilityWidget';
import MetroTransitCard from '@/components/MetroTransitCard';
import MapWrapper from '@/components/Map/MapWrapper';
import { getMetroEstimate } from '@/data/metroTransitData';
import { storageAdapter } from '@/lib/storage';
import { calculateMatchScore } from '@/lib/recommendationEngine';
import { calculateHaversineDistanceKm, getRouteEstimate } from '@/lib/routeService';
import { formatDateTime, formatDateOnly, getRelativeCountdown, filterActiveEvents } from '@/lib/dateUtils';
import { EventRecord, RouteEstimate } from '@/types';
import { getCachedActiveLiveEvents } from '@/lib/liveEventsClient';

interface EventDetailsClientProps {
  event: EventRecord;
}

export default function EventDetailsClient({ event }: EventDetailsClientProps) {
  const [isSaved, setIsSaved] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [matchScore, setMatchScore] = useState(85);
  const [matchReasons, setMatchReasons] = useState<string[]>([]);
  const [distanceKm, setDistanceKm] = useState<number | undefined>();
  const [routeEstimate, setRouteEstimate] = useState<RouteEstimate | null>(null);
  const [originName, setOriginName] = useState<string>('Your Campus');

  useEffect(() => {
    const prefs = storageAdapter.getPreferences();
    const persona = storageAdapter.getActivePersona();
    setIsSaved(storageAdapter.isEventSaved(event.id));
    setIsComparing(storageAdapter.getCompareIds().includes(event.id));

    if (persona?.collegeShort) {
      setOriginName(persona.collegeShort);
    } else if (prefs.homeLocationName) {
      setOriginName(prefs.homeLocationName.split(',')[0]);
    }

    let dist: number | undefined;
    const userLat = persona?.homeLatitude || prefs.homeLatitude;
    const userLng = persona?.homeLongitude || prefs.homeLongitude;

    if (event.eventMode !== 'online' && userLat && userLng) {
      dist = calculateHaversineDistanceKm(
        userLat,
        userLng,
        event.latitude,
        event.longitude
      );
      setDistanceKm(dist);

      // Fetch real road route & duration from OSRM OpenStreetMap routing API
      getRouteEstimate(userLat, userLng, event.latitude, event.longitude)
        .then((est) => {
          setRouteEstimate(est);
        })
        .catch((err) => {
          console.warn('Real road routing fallback to spatial estimate:', err);
        });
    }

    const match = calculateMatchScore(event, prefs, dist);
    setMatchScore(match.score);
    setMatchReasons(match.reasons);
  }, [event]);

  const handleToggleSave = () => {
    if (isSaved) {
      storageAdapter.removeSavedEvent(event.id);
    } else {
      storageAdapter.saveEvent(event.id, 'interested');
    }
    setIsSaved(!isSaved);
  };

  const handleToggleCompare = () => {
    const res = storageAdapter.toggleCompare(event.id);
    setIsComparing(res.added);
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const [countdown, setCountdown] = useState<{ label: string; isPast: boolean }>({
    label: 'Upcoming',
    isPast: false
  });
  const [similarEvents, setSimilarEvents] = useState<EventRecord[]>([]);

  useEffect(() => {
    setCountdown(getRelativeCountdown(event.startAt));
    const activePool = filterActiveEvents(getCachedActiveLiveEvents(), Date.now());
    setSimilarEvents(
      activePool
        .filter((e) => e.id !== event.id && (e.category === event.category || e.city === event.city))
        .slice(0, 3)
    );
  }, [event]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10 anim-fade-in">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Link href="/events" className="hover:text-blue-600 transition-colors">
            Events
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-bold">{event.category}</span>
          <span>/</span>
          <span className="text-slate-400 truncate max-w-xs">{event.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all duration-200"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Share'}</span>
          </button>

          <button
            onClick={handleToggleCompare}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:scale-105 active:scale-95 transition-all duration-200 ${
              isComparing
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isComparing ? 'In Compare Tray' : 'Compare'}</span>
          </button>

          <button
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold hover:scale-105 active:scale-95 transition-all duration-200 shadow-xs ${
              isSaved
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-50'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span>{isSaved ? 'Saved in My Journey' : 'Save Event'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Details & Right Route Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (8 cols): Banner, Info, Verification, Description */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-8">
          {/* Hero Banner Card */}
          <div className="relative rounded-3xl overflow-hidden border border-slate-200 bg-slate-900 text-white min-h-[280px] flex flex-col justify-end p-6 sm:p-8 group anim-card">
            <Image
              src={event.imageUrl}
              alt={event.title}
              fill
              unoptimized
              priority
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="w-full h-full object-cover opacity-35 group-hover:opacity-45 group-hover:scale-105 transition-all duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent" />

            <div className="relative space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge status={event.verificationStatus} lastVerifiedAt={event.lastVerifiedAt} />
                <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-white/20 backdrop-blur-md text-white">
                  {event.category}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-600 text-white">
                  {event.eventMode.toUpperCase()}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {event.title}
              </h1>

              <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                {event.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-2 border-t border-slate-800/80">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-400" />
                  <span>{event.collegeName}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-400" />
                  <span>{event.venueName}, {event.city}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Key Facts Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs anim-card">
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Start Date</span>
              <span className="text-sm font-black text-slate-900 block mt-1">
                {formatDateOnly(event.startAt)}
              </span>
              <span className="text-xs text-slate-500">{new Date(event.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Reg. Deadline</span>
              <span className="text-sm font-black text-rose-600 block mt-1">
                {formatDateOnly(event.registrationDeadline)}
              </span>
              <span className="text-xs text-slate-500">{countdown.label}</span>
            </div>

            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Registration Fee</span>
              <span className="text-sm font-black text-emerald-600 block mt-1">
                {event.fee === 0 || event.fee === null ? 'FREE ENTRY' : `₹${event.fee}`}
              </span>
              <span className="text-xs text-slate-500">
                {event.participationType === 'individual'
                  ? 'Individual (Solo)'
                  : event.participationType === 'team'
                  ? `Team (${event.minTeamSize ?? 2}–${event.maxTeamSize ?? 4} members)`
                  : event.participationType === 'both'
                  ? `Solo or Team (${event.minTeamSize ?? 1}–${event.maxTeamSize ?? 4} members)`
                  : event.teamSize || 'Individual / Team'}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Prizes / Perks</span>
              <span className="text-sm font-black text-blue-600 block mt-1 truncate">
                {event.prizePool || 'Certificates & Swag'}
              </span>
              <span className="text-xs text-slate-500">Cloud Credits & Medals</span>
            </div>
          </div>

          {/* Description & Eligibility */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3">About the Event</h3>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Eligibility & Requirements</h3>
              <p className="text-sm text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200">
                {event.eligibility}
              </p>
            </div>

            {/* Skills required */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Skills & Technologies</h3>
              <div className="flex flex-wrap gap-2">
                {event.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Official Source & Verification Intelligence Box */}
            <div className="border-t border-slate-100 pt-6 bg-slate-50/70 -mx-6 sm:-mx-8 -mb-6 sm:-mb-8 p-6 sm:p-8 rounded-b-2xl border-dashed">
              <div className="flex items-center gap-2 mb-2">
                <VerificationBadge status={event.verificationStatus} />
                <span className="text-xs font-bold text-slate-700">Verified Intelligence</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Event details are verified from official college channels. Always check the primary host portal for last-minute room adjustments or weather changes.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
                >
                  <span>Official Registration Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <a
                  href={event.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-all"
                >
                  <span>View Source / Notice</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Venue & Static Map Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Venue Location</h3>
                <p className="text-xs text-slate-500">{event.venueName} • {event.address}</p>
              </div>
              <Link
                href={`/planner?eventId=${event.id}`}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <span>Full Road Planner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <MapWrapper
              events={[event]}
              selectedEventId={event.id}
              center={[event.latitude, event.longitude]}
              zoom={13}
              height="300px"
            />
          </div>

          {/* Delhi-NCR Metro Transit Intelligence for Event */}
          {event.eventMode !== 'online' && (
            <MetroTransitCard
              metroRoute={getMetroEstimate(
                'loc-rkgit',
                event.id,
                routeEstimate?.distanceKm || distanceKm || 25
              )}
              eventTitle={event.title}
            />
          )}
        </div>

        {/* Right Column (4 cols): AI Match Breakdown + "Can I Make It?" Engine */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* AI Match Breakdown Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Student Match Breakdown</span>
              <MatchScoreBadge score={matchScore} size="sm" />
            </h3>
            <p className="text-xs text-slate-500">
              Scored based on your active profile interests, skills, and max travel distance.
            </p>
            <MatchScoreBadge score={matchScore} reasons={matchReasons} showDetails={true} />
          </div>

          {/* Embedded Feasibility Engine with Live Distance */}
          <FeasibilityWidget
            eventStartTime={event.startAt}
            defaultTravelDurationMinutes={
              routeEstimate?.durationMinutes ||
              (distanceKm ? Math.max(25, Math.round((distanceKm / 28) * 60)) : 50)
            }
            distanceKm={distanceKm}
            roadDistanceKm={routeEstimate?.distanceKm}
            roadDurationMinutes={routeEstimate?.durationMinutes}
            routeSummary={routeEstimate?.summary}
            originLocationName={originName}
          />

          {/* Similar Opportunities */}
          {similarEvents.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Similar Nearby Opportunities</h3>
              <div className="space-y-3">
                {similarEvents.map((sim) => (
                  <Link
                    key={sim.id}
                    href={`/events/${sim.id}`}
                    className="block p-3 rounded-xl bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 transition-colors group"
                  >
                    <span className="text-[10px] font-bold text-blue-600 uppercase block">{sim.category}</span>
                    <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors truncate">
                      {sim.title}
                    </h4>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      {sim.collegeName} • {formatDateOnly(sim.startAt)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
