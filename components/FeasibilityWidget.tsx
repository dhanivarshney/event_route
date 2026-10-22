'use client';

import React, { useState } from 'react';
import {
  Clock,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Info,
  Car
} from 'lucide-react';
import { calculateFeasibility } from '@/lib/feasibilityEngine';
import { formatTimeOnly, formatDateTime, formatDurationMinutes } from '@/lib/dateUtils';
import { DEMO_LOCATIONS } from '@/data/demoLocations';

interface FeasibilityWidgetProps {
  eventStartTime: string;
  defaultTravelDurationMinutes?: number;
  compact?: boolean;
  distanceKm?: number;
  roadDistanceKm?: number;
  roadDurationMinutes?: number;
  routeSummary?: string;
  originLocationName?: string;
}

export default function FeasibilityWidget({
  eventStartTime,
  defaultTravelDurationMinutes = 45,
  compact = false,
  distanceKm,
  roadDistanceKm,
  roadDurationMinutes,
  routeSummary,
  originLocationName
}: FeasibilityWidgetProps) {
  const initialDuration = roadDurationMinutes || defaultTravelDurationMinutes;
  const [travelDuration, setTravelDuration] = useState<number>(initialDuration);
  const [safetyBuffer, setSafetyBuffer] = useState<number>(30); // 30 min buffer default
  const [userPlannedDeparture, setUserPlannedDeparture] = useState<string>('');

  // Keep travelDuration in sync when roadDurationMinutes or defaultTravelDurationMinutes changes
  React.useEffect(() => {
    if (roadDurationMinutes) {
      setTravelDuration(roadDurationMinutes);
    } else if (defaultTravelDurationMinutes) {
      setTravelDuration(defaultTravelDurationMinutes);
    }
  }, [roadDurationMinutes, defaultTravelDurationMinutes]);

  const result = calculateFeasibility({
    eventStartTime,
    estimatedTravelDurationMinutes: travelDuration,
    safetyBufferMinutes: safetyBuffer,
    plannedDepartureTime: userPlannedDeparture || undefined
  });

  return (
    <div
      className={`rounded-2xl border transition-all anim-fade-in ${
        result.verdictBadgeColor === 'green'
          ? 'bg-gradient-to-b from-emerald-50/50 to-white border-emerald-200'
          : result.verdictBadgeColor === 'amber'
          ? 'bg-gradient-to-b from-amber-50/50 to-white border-amber-200'
          : 'bg-gradient-to-b from-rose-50/50 to-white border-rose-200'
      } p-5 sm:p-6 shadow-sm`}
    >
      {/* Header & Verdict Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              result.verdictBadgeColor === 'green'
                ? 'bg-emerald-600 text-white'
                : result.verdictBadgeColor === 'amber'
                ? 'bg-amber-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Can I Make It?
              <span className="text-xs font-normal text-slate-600">
                (Journey Feasibility Engine)
              </span>
            </h3>
            <p className="text-xs text-slate-600">
              Event starts: <span className="font-semibold text-slate-800">{formatDateTime(eventStartTime)}</span>
            </p>
          </div>
        </div>

        {/* Verdict Badge */}
        <div
          className={`self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border shadow-2xs ${
            result.verdictBadgeColor === 'green'
              ? 'bg-emerald-100/80 text-emerald-800 border-emerald-300'
              : result.verdictBadgeColor === 'amber'
              ? 'bg-amber-100/80 text-amber-900 border-amber-300'
              : 'bg-rose-100/80 text-rose-900 border-rose-300'
          }`}
        >
          {result.verdictBadgeColor === 'green' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : result.verdictBadgeColor === 'amber' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          )}
          <span>{result.verdictLabel}</span>
        </div>
      </div>

      {/* Distance & Origin Badge if provided */}
      {distanceKm !== undefined && (() => {
        // Use real calculated road distance and road duration if available
        const actualRoadKm = roadDistanceKm ?? Math.round(distanceKm * 1.35 * 10) / 10;
        const lowMin = roadDurationMinutes ? Math.max(10, Math.round(roadDurationMinutes * 0.85 / 5) * 5) : Math.ceil((actualRoadKm / 35) * 60 / 5) * 5;
        const highMin = roadDurationMinutes ? Math.max(15, Math.round(roadDurationMinutes * 1.3 / 5) * 5) : Math.ceil((actualRoadKm / 20) * 60 / 5) * 5;
        const exactMin = roadDurationMinutes ?? Math.round((actualRoadKm / 28) * 60);

        return (
          <div className="mt-3.5 mb-1 px-3.5 py-2.5 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-700">
                <Car className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  From <strong className="text-slate-900">{originLocationName || 'Your Campus'}</strong>
                  {' · '}
                  <strong className="text-slate-900 font-extrabold">{actualRoadKm} km</strong> driving distance
                </span>
              </div>
              <span className="text-[11px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded-md border border-blue-200 shrink-0 ml-2">
                ~{exactMin} mins drive
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 ml-6 text-[11px] text-slate-500">
              <svg className="w-3 h-3 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
              <span>
                Real Traffic Duration:{' '}
                <strong className="text-slate-800 font-bold">{lowMin}–{highMin} min by road</strong>
                <span className="text-slate-400 ml-1.5">
                  ({routeSummary || 'Real navigation road estimate'})
                </span>
              </span>
            </div>
          </div>
        );
      })()}

      {/* Main Calculated Results Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-600 block uppercase">
            Recommended Departure
          </span>
          <span className="text-lg font-black text-blue-700">
            {result.recommendedDeparture ? formatTimeOnly(result.recommendedDeparture) : 'N/A'}
          </span>
          <span className="text-[10px] text-slate-600 block mt-0.5">Calculated latest exit</span>
        </div>

        <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-600 block uppercase">
            Target Venue Arrival
          </span>
          <span className="text-lg font-black text-slate-800">
            {result.targetArrival ? formatTimeOnly(result.targetArrival) : 'N/A'}
          </span>
          <span className="text-[10px] text-slate-600 block mt-0.5">
            {safetyBuffer}m before gates close
          </span>
        </div>

        <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-600 block uppercase">
            Estimated Travel Time
          </span>
          <span className="text-lg font-black text-slate-800">
            {formatDurationMinutes(travelDuration)}
          </span>
          <span className="text-[10px] text-slate-600 block mt-0.5">
            {distanceKm !== undefined ? `~${Math.round(distanceKm)} km transit` : 'Road / transit estimate'}
          </span>
        </div>

        <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-600 block uppercase">
            Safety Cushion
          </span>
          <span
            className={`text-lg font-black ${
              (result.spareBufferMinutes ?? safetyBuffer) >= 20
                ? 'text-emerald-600'
                : (result.spareBufferMinutes ?? safetyBuffer) >= 10
                ? 'text-amber-600'
                : 'text-rose-600'
            }`}
          >
            {result.spareBufferMinutes !== undefined
              ? `${result.spareBufferMinutes}m margin`
              : `${safetyBuffer}m buffer`}
          </span>
          <span className="text-[10px] text-slate-600 block mt-0.5">Registration & queue room</span>
        </div>
      </div>

      {/* Interactive Controls & Sliders */}
      {!compact && (
        <div className="space-y-4 pt-2 border-t border-slate-200/60">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Travel Duration Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                <span>Estimated Transit Duration:</span>
                <span className="text-blue-600">{formatDurationMinutes(travelDuration)}</span>
              </div>
              <input
                type="range"
                min={15}
                max={150}
                step={5}
                value={travelDuration}
                onChange={(e) => setTravelDuration(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-[10px] text-slate-600 mt-1">
                <span>15 min</span>
                <span>45 min</span>
                <span>90 min</span>
                <span>150 min</span>
              </div>
            </div>

            {/* Safety Buffer Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                <span>Arrival Safety Buffer:</span>
                <span className="text-indigo-600">{safetyBuffer} minutes before start</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={5}
                value={safetyBuffer}
                onChange={(e) => setSafetyBuffer(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-slate-600 mt-1">
                <span>10m (Tight)</span>
                <span>30m (Recommended)</span>
                <span>60m (Safe)</span>
              </div>
            </div>
          </div>

          {/* Practical Advice & Explanation */}
          <div className="p-3.5 bg-white/90 rounded-xl border border-slate-200 text-xs space-y-2">
            <p className="font-semibold text-slate-800 leading-relaxed">
              {result.explanation}
            </p>
            {result.advice.length > 0 && (
              <ul className="space-y-1 text-slate-600">
                {result.advice.map((adv, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Transit Disclaimer Footer */}
      <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center gap-1.5 text-[11px] text-slate-600">
        <Info className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <span>
          Travel times are deterministic models based on typical NCR traffic. Actual metro intervals and highway congestion may vary.
        </span>
      </div>
    </div>
  );
}
