'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Calendar,
  MapPin,
  Clock,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  Sparkles,
  Layers,
  Check,
  Building2,
  Users,
  ExternalLink
} from 'lucide-react';
import { EventRecord } from '../types';
import VerificationBadge from './VerificationBadge';
import MatchScoreBadge from './MatchScoreBadge';
import { storageAdapter } from '@/lib/storage';
import { calculateMatchScore } from '@/lib/recommendationEngine';
import { calculateHaversineDistanceKm } from '@/lib/routeService';
import { formatDateTime, getRelativeCountdown } from '@/lib/dateUtils';

interface EventCardProps {
  event: EventRecord;
  onOpenCoordination?: (event: EventRecord) => void;
}

export default function EventCard({ event, onOpenCoordination }: EventCardProps) {
  const [isSaved, setIsSaved] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [matchScore, setMatchScore] = useState<number>(85);
  const [matchReasons, setMatchReasons] = useState<string[]>([]);
  const [distanceKm, setDistanceKm] = useState<number | undefined>();

  useEffect(() => {
    const prefs = storageAdapter.getPreferences();
    setIsSaved(storageAdapter.isEventSaved(event.id));
    setIsComparing(storageAdapter.getCompareIds().includes(event.id));

    let dist: number | undefined;
    if (event.eventMode !== 'online' && prefs.homeLatitude && prefs.homeLongitude) {
      dist = calculateHaversineDistanceKm(
        prefs.homeLatitude,
        prefs.homeLongitude,
        event.latitude,
        event.longitude
      );
      setDistanceKm(dist);
    }

    const match = calculateMatchScore(event, prefs, dist);
    setMatchScore(match.score);
    setMatchReasons(match.reasons);

    const onStorageUpdate = () => {
      setIsSaved(storageAdapter.isEventSaved(event.id));
      setIsComparing(storageAdapter.getCompareIds().includes(event.id));
    };

    window.addEventListener('eventroute_saved_events_updated', onStorageUpdate);
    window.addEventListener('eventroute_compare_updated', onStorageUpdate);

    return () => {
      window.removeEventListener('eventroute_saved_events_updated', onStorageUpdate);
      window.removeEventListener('eventroute_compare_updated', onStorageUpdate);
    };
  }, [event]);

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isSaved) {
      storageAdapter.removeSavedEvent(event.id);
    } else {
      storageAdapter.saveEvent(event.id, 'interested');
    }
    setIsSaved(!isSaved);
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    const result = storageAdapter.toggleCompare(event.id);
    setIsComparing(result.added);
  };

  const [countdown, setCountdown] = useState<{ label: string; isPast: boolean }>({
    label: 'Upcoming',
    isPast: false
  });

  useEffect(() => {
    setCountdown(getRelativeCountdown(event.startAt));
  }, [event.startAt]);

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/90 hover:border-blue-500/80 hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden anim-card">
      {/* Top Media & Badges Banner */}
      <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
        <Image
          src={event.imageUrl}
          alt={event.title}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/30 to-transparent" />

        {/* Top Floating Tags */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-white/95 text-slate-800 shadow-xs backdrop-blur-xs group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
              {event.category}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold text-white backdrop-blur-xs shadow-xs ${
                event.eventMode === 'offline'
                  ? 'bg-blue-600/90'
                  : event.eventMode === 'hybrid'
                  ? 'bg-purple-600/90'
                  : 'bg-emerald-600/90'
              }`}
            >
              {event.eventMode.toUpperCase()}
            </span>
            {event.id.startsWith('real-nat-') ? (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold text-amber-950 bg-amber-300 shadow-xs backdrop-blur-xs">
                🏆 National Flagship
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-blue-900 bg-blue-100 shadow-xs backdrop-blur-xs">
                📍 Local Collegiate
              </span>
            )}
          </div>

          <button
            onClick={handleToggleSave}
            title={isSaved ? 'Remove from My Journey' : 'Save to My Journey'}
            className={`p-2 rounded-xl backdrop-blur-md transition-all shadow-sm active:scale-90 ${
              isSaved
                ? 'bg-blue-600 text-white shadow-blue-500/40 shadow-md'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-blue-600'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="w-4 h-4 fill-white" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Bottom image overlay with countdown & Match */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <div className="flex items-center gap-2">
            <MatchScoreBadge score={matchScore} size="sm" />
            <VerificationBadge status={event.verificationStatus} />
          </div>

          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700/60 text-slate-200">
            {countdown.label}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div className="space-y-2.5">
          {/* Organizer / College */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 truncate">
            <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">{event.collegeName}</span>
          </div>

          {/* Event Title */}
          <Link href={`/events/${event.id}`}>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors line-clamp-1">
              {event.title}
            </h3>
          </Link>

          {/* Tagline */}
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {event.tagline}
          </p>

          {/* Metadata Grid */}
          <div className="pt-2 space-y-1.5 text-xs text-slate-600 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span>{formatDateTime(event.startAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <MapPin className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="truncate">
                  {event.city} • {event.venueName}
                </span>
              </div>
              {distanceKm !== undefined && (() => {
                const roadKm = Math.round(distanceKm * 1.35 * 10) / 10;
                const estMin = Math.round((roadKm / 28) * 60);
                return (
                  <span className="text-[11px] font-bold text-blue-700 shrink-0 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60" title={`~${roadKm} km road route, ~${estMin} mins driving`}>
                    ~{roadKm} km · {estMin}m
                  </span>
                );
              })()}
            </div>
          </div>

          {/* Skills pills */}
          <div className="pt-2 flex flex-wrap gap-1">
            {event.skills.slice(0, 3).map((s) => (
              <span
                key={s}
                className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
              >
                {s}
              </span>
            ))}
            {event.skills.length > 3 && (
              <span className="text-[10px] text-slate-600 px-1 py-0.5">
                +{event.skills.length - 3}
              </span>
            )}
          </div>
        </div>

        {/* Actions & Compare Bar */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {/* Compare toggle */}
          <button
            onClick={handleToggleCompare}
            className={`text-xs font-semibold px-2 py-1.5 rounded-lg border transition-colors flex items-center gap-1 ${
              isComparing
                ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                : 'text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isComparing ? 'Comparing' : 'Compare'}</span>
          </button>

          {/* Action Links */}
          <div className="flex items-center gap-1.5">
            <Link
              href={`/events/${event.id}`}
              className="text-xs font-semibold text-slate-700 hover:text-blue-600 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Details
            </Link>
            <Link
              href={`/planner?eventId=${event.id}`}
              className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-xs"
            >
              <span>Plan Route</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
