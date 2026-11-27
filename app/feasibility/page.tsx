'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  SlidersHorizontal,
  Info,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  HelpCircle,
  Car
} from 'lucide-react';
import { calculateFeasibility } from '@/lib/feasibilityEngine';
import { formatTimeOnly, formatDateTime, formatDurationMinutes, filterActiveEvents } from '@/lib/dateUtils';
import { SEED_EVENTS } from '@/data/seedEvents';
import { storageAdapter } from '@/lib/storage';
import { calculateHaversineDistanceKm, getRouteEstimate } from '@/lib/routeService';
import { RouteEstimate } from '@/types';
import { useLiveEvents } from '@/lib/liveEventsClient';

export default function FeasibilityPage() {
  const { events: liveEvents } = useLiveEvents(undefined, 'all');
  const [nowMs, setNowMs] = useState<number | null>(null);
  React.useEffect(() => {
    setNowMs(Date.now());
  }, []);
  const activeEvents = React.useMemo(() => {
    const filtered = nowMs !== null ? filterActiveEvents(liveEvents, nowMs) : liveEvents;
    return filtered.length > 0 ? filtered : SEED_EVENTS;
  }, [liveEvents, nowMs]);

  const [selectedEventId, setSelectedEventId] = useState<string>(
    activeEvents[0]?.id || SEED_EVENTS[0]?.id || ''
  );
  const [customStartTime, setCustomStartTime] = useState<string>('2027-01-15T10:00');
  const [useCustomTime, setUseCustomTime] = useState<boolean>(false);
  const [travelDuration, setTravelDuration] = useState<number>(65);
  const [safetyBuffer, setSafetyBuffer] = useState<number>(30);
  const [plannedDepartureTime, setPlannedDepartureTime] = useState<string>('');
  const [distanceKm, setDistanceKm] = useState<number | undefined>();
  const [routeEstimate, setRouteEstimate] = useState<RouteEstimate | null>(null);
  const [originName, setOriginName] = useState<string>('Your Campus');

  const selectedEvent =
    activeEvents.find((e) => e.id === selectedEventId) || activeEvents[0] || SEED_EVENTS[0];

  React.useEffect(() => {
    const prefs = storageAdapter.getPreferences();
    const persona = storageAdapter.getActivePersona();
    const userLat = persona?.homeLatitude || prefs.homeLatitude;
    const userLng = persona?.homeLongitude || prefs.homeLongitude;

    if (persona?.collegeShort) {
      setOriginName(persona.collegeShort);
    } else if (prefs.homeLocationName) {
      setOriginName(prefs.homeLocationName.split(',')[0]);
    }

    if (selectedEvent && userLat && userLng && selectedEvent.eventMode !== 'online') {
      const d = calculateHaversineDistanceKm(
        userLat,
        userLng,
        selectedEvent.latitude,
        selectedEvent.longitude
      );
      setDistanceKm(d);
      
      // Default spatial calibration immediately
      const estMins = Math.max(25, Math.round(((d * 1.35) / 28) * 60));
      setTravelDuration(estMins);

      // Fetch real road route from OSRM OpenStreetMap routing API
      getRouteEstimate(userLat, userLng, selectedEvent.latitude, selectedEvent.longitude)
        .then((est) => {
          setRouteEstimate(est);
          if (est.durationMinutes) {
            setTravelDuration(est.durationMinutes);
          }
        })
        .catch((err) => {
          console.warn('Real road routing fallback in sandbox:', err);
        });
    }
  }, [selectedEventId]);

  const effectiveStartTime = useCustomTime
    ? new Date(customStartTime).toISOString()
    : selectedEvent.startAt;

  const result = calculateFeasibility(
    {
      eventStartTime: effectiveStartTime,
      estimatedTravelDurationMinutes: travelDuration,
      safetyBufferMinutes: safetyBuffer,
      plannedDepartureTime: plannedDepartureTime || undefined
    },
    nowMs !== null ? new Date(nowMs) : new Date(0)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Page Header */}
      <div className="max-w-3xl space-y-3 anim-slide-up">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <Clock className="w-3.5 h-3.5" />
          <span>Core Differentiator — Journey Feasibility Engine</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          “Can I Make It?” Sandbox
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          The signature algorithmic engine of EventRoute. Test scenarios, calibrate arrival cushions,
          and discover the exact departure window required to avoid missing event registrations.
        </p>
      </div>

      {/* Main Sandbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (6 cols): Configurator Inputs */}
        <div className="lg:col-span-6 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6 anim-card">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-600" />
              <span>Input Parameters</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust travel time, buffer margins, or specify a test event.
            </p>
          </div>

          {/* Event selector vs custom timestamp toggle */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="feasibility-event-select" className="text-xs font-bold text-slate-700 uppercase">
                Target Event:
              </label>
              <button
                type="button"
                onClick={() => setUseCustomTime(!useCustomTime)}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {useCustomTime ? 'Use Seed Event instead' : 'Set custom date/time'}
              </button>
            </div>

            {!useCustomTime ? (
              <select
                id="feasibility-event-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:ring-2 focus:ring-blue-600"
              >
                {activeEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} — {formatDateTime(ev.startAt)}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="datetime-local"
                value={customStartTime}
                onChange={(e) => setCustomStartTime(e.target.value)}
                className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:ring-2 focus:ring-blue-600"
              />
            )}
          </div>

          {/* Travel Duration Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Estimated Road / Metro Duration:</span>
              <span className="text-blue-600">{formatDurationMinutes(travelDuration)}</span>
            </div>
            <input
              type="range"
              min={10}
              max={180}
              step={5}
              value={travelDuration}
              onChange={(e) => setTravelDuration(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>10m (Local)</span>
              <span>60m (NCR Corridor)</span>
              <span>120m (Cross-State)</span>
              <span>180m</span>
            </div>
          </div>

          {/* Safety Buffer Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Gate & Registration Safety Buffer:</span>
              <span className="text-indigo-600">{safetyBuffer} minutes before event</span>
            </div>
            <input
              type="range"
              min={10}
              max={90}
              step={5}
              value={safetyBuffer}
              onChange={(e) => setSafetyBuffer(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>10m (Tight)</span>
              <span>30m (Recommended)</span>
              <span>60m (Safe)</span>
              <span>90m</span>
            </div>
          </div>

          {/* Optional: User planned departure test */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-700 uppercase block">
              Optional: Test Your Intended Departure Time
            </label>
            <input
              type="datetime-local"
              value={plannedDepartureTime}
              onChange={(e) => setPlannedDepartureTime(e.target.value)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800"
            />
            <span className="text-[11px] text-slate-600 block">
              Leave blank to automatically view the recommended departure time.
            </span>
          </div>
        </div>

        {/* Right Column (6 cols): Result Breakdown & Algorithm Explanation */}
        <div className="lg:col-span-6 space-y-6">
          {/* Main Verdict Card */}
          <div
            className={`p-6 sm:p-8 rounded-3xl border shadow-sm anim-card anim-fade-in ${
              result.verdictBadgeColor === 'green'
                ? 'bg-gradient-to-b from-emerald-50/60 to-white border-emerald-200'
                : result.verdictBadgeColor === 'amber'
                ? 'bg-gradient-to-b from-amber-50/60 to-white border-amber-200'
                : 'bg-gradient-to-b from-rose-50/60 to-white border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between gap-3 mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Evaluation Output
              </span>
              <span
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  result.verdictBadgeColor === 'green'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : result.verdictBadgeColor === 'amber'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                {result.verdictLabel}
              </span>
            </div>

            <div className="space-y-4">
              {/* Real Road Route & Distance Badge */}
              {distanceKm !== undefined && (
                <div className="p-3.5 bg-white/90 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Car className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>
                      From <strong>{originName}</strong>: <strong className="text-slate-900 font-extrabold">{routeEstimate?.distanceKm ?? Math.round(distanceKm * 1.35 * 10) / 10} km driving</strong>
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                    ~{routeEstimate?.durationMinutes ?? travelDuration} mins road trip
                  </span>
                </div>
              )}

              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
                <span className="text-xs font-bold text-slate-600 uppercase block">
                  Recommended Departure Time
                </span>
                <span className="text-3xl font-black text-blue-700 block mt-1">
                  {result.recommendedDeparture ? formatTimeOnly(result.recommendedDeparture) : 'N/A'}
                </span>
                <span className="text-xs text-slate-600 block mt-1">
                  {result.recommendedDeparture ? formatDateTime(result.recommendedDeparture) : ''}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-white rounded-xl border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-600 uppercase block">
                    Target Venue Arrival
                  </span>
                  <span className="text-base font-black text-slate-900 block mt-0.5">
                    {result.targetArrival ? formatTimeOnly(result.targetArrival) : 'N/A'}
                  </span>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-600 uppercase block">
                    Safety Margin
                  </span>
                  <span className="text-base font-black text-slate-900 block mt-0.5">
                    {result.spareBufferMinutes !== undefined
                      ? `${result.spareBufferMinutes} min`
                      : `${safetyBuffer} min`}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-white/90 rounded-2xl border border-slate-200 text-xs space-y-2">
                <p className="font-semibold text-slate-900 leading-relaxed">
                  {result.explanation}
                </p>
                {result.advice.map((adv, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-slate-600">
                    <ArrowRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{adv}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mathematical Proof Card */}
          <div className="bg-slate-900 text-slate-200 p-6 rounded-3xl border border-slate-800 shadow-md space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>Deterministic Calculation Breakdown</span>
            </h3>
            <div className="font-mono text-xs bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1.5 text-blue-300">
              <p>Target Arrival = Event Start ({formatTimeOnly(effectiveStartTime)}) − Safety Buffer ({safetyBuffer}m)</p>
              <p>Recommended Departure = Target Arrival ({result.targetArrival ? formatTimeOnly(result.targetArrival) : '...'}) − Travel Time ({travelDuration}m)</p>
              {result.estimatedArrival && (
                <p className="text-emerald-300">
                  Estimated Arrival = Planned Departure + Travel Time = {formatTimeOnly(result.estimatedArrival)}
                </p>
              )}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              No machine-learning hallucinations: pure, explainable arithmetic that students can rely upon for high-stakes college contests.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
