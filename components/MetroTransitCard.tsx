'use client';

import React, { useState } from 'react';
import {
  Train,
  ArrowRight,
  Clock,
  Banknote,
  Footprints,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  MapPin,
  Compass,
  ArrowRightLeft,
  ShieldCheck,
  Info
} from 'lucide-react';
import { MetroStationRoute } from '@/types';
import { formatDurationMinutes } from '@/lib/dateUtils';

interface MetroTransitCardProps {
  metroRoute: MetroStationRoute;
  eventTitle: string;
}

export default function MetroTransitCard({ metroRoute, eventTitle }: MetroTransitCardProps) {
  const [showStationList, setShowStationList] = useState(false);

  const totalCommuteMinutes =
    metroRoute.firstMileWalkingMinutes +
    metroRoute.estimatedTransitMinutes +
    metroRoute.lastMileWalkingMinutes;

  return (
    <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white rounded-3xl p-5 sm:p-6 border border-blue-700/50 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 shrink-0">
            <Train className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-white tracking-tight">
                Delhi-NCR Metro Transit Guide
              </h4>
              <span className="text-[10px] font-bold bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-400/30">
                Official DMRC
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Verified low-cost rail navigation for {eventTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 self-end sm:self-auto bg-slate-800/60 px-3.5 py-1.5 rounded-xl border border-slate-700/60">
          <div>
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Fare (SmartCard/UPI)</span>
            <span className="text-lg font-black text-emerald-400">₹{metroRoute.fareInr}</span>
          </div>
          {metroRoute.totalDistanceKm && (
            <div className="border-l border-slate-700 pl-3">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Rail Distance</span>
              <span className="text-sm font-bold text-slate-200">~{metroRoute.totalDistanceKm} km</span>
            </div>
          )}
        </div>
      </div>

      {/* Transit Steps Sequence */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Step 1: First Mile */}
        <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-2">
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 shrink-0 mt-0.5">
              <Footprints className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wider block">
                Stage 1 • Campus to Metro
              </span>
              <span className="text-xs font-bold text-slate-100 block mt-0.5 leading-snug">
                {metroRoute.originStation}
              </span>
              <span className="text-[11px] text-slate-400 mt-1 block">
                ⏱️ ~{metroRoute.firstMileWalkingMinutes} min e-rickshaw / walk
              </span>
            </div>
          </div>
          {metroRoute.firstMileGuide && (
            <p className="text-[11px] text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
              {metroRoute.firstMileGuide}
            </p>
          )}
        </div>

        {/* Step 2: Metro Train Network Ride */}
        <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-2">
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <Train className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider block">
                Stage 2 • Metro Train ({metroRoute.totalStations} Stations)
              </span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {metroRoute.lines.map((l, idx) => {
                  const color = metroRoute.lineColors?.[idx] || '#2563EB';
                  return (
                    <span
                      key={idx}
                      className="text-[10px] font-extrabold px-2 py-0.5 rounded-md text-white shadow-xs"
                      style={{ backgroundColor: color }}
                    >
                      {l}
                    </span>
                  );
                })}
              </div>
              <span className="text-[11px] text-slate-400 mt-1.5 block">
                ⏱️ ~{metroRoute.estimatedTransitMinutes} mins on train (every ~{metroRoute.frequencyMinutes || 4} mins)
              </span>
            </div>
          </div>
          {metroRoute.interchanges.length > 0 ? (
            <div className="text-[11px] text-amber-300 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 leading-relaxed flex items-start gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>Interchange:</strong> {metroRoute.interchanges.join(', ')}
                {metroRoute.interchangeWaitMinutes ? ` (~${metroRoute.interchangeWaitMinutes}m transfer)` : ''}
              </span>
            </div>
          ) : (
            <div className="text-[11px] text-emerald-300 bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Direct Single-Train Ride (No interchange needed)</span>
            </div>
          )}
        </div>

        {/* Step 3: Last Mile */}
        <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-2">
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-purple-400 uppercase tracking-wider block">
                Stage 3 • Metro to Venue Gate
              </span>
              <span className="text-xs font-bold text-slate-100 block mt-0.5 leading-snug">
                {metroRoute.destinationStation}
              </span>
              <span className="text-[11px] text-slate-400 mt-1 block">
                ⏱️ ~{metroRoute.lastMileWalkingMinutes} min campus entry walk
              </span>
            </div>
          </div>
          {metroRoute.lastMileGuide && (
            <p className="text-[11px] text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
              {metroRoute.lastMileGuide}
            </p>
          )}
        </div>
      </div>

      {/* Accordion: Interactive List of Exact Stations with Names */}
      {metroRoute.detailedStations && metroRoute.detailedStations.length > 0 && (
        <div className="bg-slate-900/70 rounded-2xl border border-slate-800 overflow-hidden">
          <button
            onClick={() => setShowStationList(!showStationList)}
            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
              <Compass className="w-4 h-4 text-blue-400" />
              <span>
                View Full Station Itinerary ({metroRoute.detailedStations.length} Stops Named)
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-blue-400 font-semibold">
              <span>{showStationList ? 'Hide Stops' : 'Expand Station Names'}</span>
              {showStationList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {showStationList && (
            <div className="px-4 pb-4 pt-1 space-y-2 border-t border-slate-800/80">
              <p className="text-[11px] text-slate-400 mb-2">
                Turn-by-turn stop order on DMRC / NMRC network:
              </p>
              <div className="relative pl-6 space-y-2.5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-700">
                {metroRoute.detailedStations.map((stn, idx) => (
                  <div key={idx} className="relative flex items-start gap-2.5 text-xs">
                    {/* Bullet marker */}
                    <span
                      className={`absolute -left-6 top-1 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
                        stn.isInterchange ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-950' : ''
                      }`}
                      style={{ backgroundColor: stn.lineColor }}
                    />
                    <div className="flex-1 bg-slate-950/80 p-2 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 w-4">
                          {idx + 1}.
                        </span>
                        <span
                          className={`font-bold ${
                            stn.isInterchange ? 'text-amber-300 font-extrabold' : 'text-slate-200'
                          }`}
                        >
                          {stn.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded text-white"
                          style={{ backgroundColor: stn.lineColor }}
                        >
                          {stn.line}
                        </span>
                        {stn.isInterchange && (
                          <span className="text-[10px] font-extrabold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-400/30">
                            🔄 INTERCHANGE
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Detailed Side-by-Side Fare & Travel Expense Matrix */}
      {(() => {
        const roadDistance = metroRoute.totalDistanceKm || 25;
        // Real Delhi-NCR Transit Rates:
        // Metro Total: Stage 1 E-Rickshaw (₹15-20) + DMRC Train (₹metroRoute.fareInr) + Stage 3 E-Rickshaw/Walk (₹10-15)
        const firstMileCost = 15;
        const lastMileCost = 10;
        const totalMetroDoorToDoor = firstMileCost + metroRoute.fareInr + lastMileCost;

        // Shared Auto / Regional Transit:
        // Base ₹25 + ₹8/km
        const sharedAutoFare = Math.round(25 + roadDistance * 8.5);

        // Private Taxi / Cab (Ola/Uber Sedans / Micro in NCR):
        // Base fare ₹50 + ₹14.5/km + toll/taxes/fuel surcharge ~₹30
        const privateTaxiMin = Math.round(50 + roadDistance * 14 + 25);
        const privateTaxiMax = Math.round(60 + roadDistance * 17.5 + 40);

        // Savings:
        const savingsAmount = privateTaxiMin - totalMetroDoorToDoor;

        return (
          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Banknote className="w-4 h-4 text-emerald-400" />
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-200">
                  Total Travel Cost Comparison (Door-to-Door)
                </h5>
              </div>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 self-start sm:self-auto">
                Save ~₹{savingsAmount} by taking Metro
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Option 1: Metro Network (Cheapest & Recommended for Students) */}
              <div className="bg-blue-950/40 border-2 border-blue-500/60 rounded-xl p-3.5 relative flex flex-col justify-between space-y-3">
                <div className="absolute -top-2.5 right-3 bg-blue-600 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-xs">
                  ★ Student Pick
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-blue-400 text-xs font-extrabold">
                    <Train className="w-4 h-4" />
                    <span>DMRC Metro Route</span>
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-white">₹{totalMetroDoorToDoor}</span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Total all-inclusive</span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-slate-300 pt-2 border-t border-blue-900/60">
                  <div className="flex justify-between">
                    <span className="text-slate-400">• Train Ticket:</span>
                    <span className="font-bold text-white">₹{metroRoute.fareInr}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">• 1st-Mile E-Rickshaw:</span>
                    <span>₹{firstMileCost}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">• Last-Mile Gate Auto:</span>
                    <span>₹{lastMileCost}</span>
                  </div>
                </div>

                <div className="text-[10px] text-blue-300 bg-blue-500/10 p-1.5 rounded-lg border border-blue-500/20 text-center font-medium">
                  Zero Traffic Jams • High Reliability
                </div>
              </div>

              {/* Option 2: Shared Auto / Shuttle */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold">
                    <span>🛺 Shared Auto / Bus</span>
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-slate-200">₹{sharedAutoFare}</span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Per passenger approx</span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-slate-400 pt-2 border-t border-slate-800">
                  <div className="flex justify-between">
                    <span>• Base Fare:</span>
                    <span>₹25</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Highway Rate:</span>
                    <span>~₹8.5/km</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Total Distance:</span>
                    <span>~{roadDistance} km</span>
                  </div>
                </div>

                <div className="text-[10px] text-amber-400/90 bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20 text-center font-medium">
                  Moderate Comfort • Variable Timing
                </div>
              </div>

              {/* Option 3: Private Taxi / Uber / Ola */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center gap-1.5 text-rose-400 text-xs font-bold">
                    <span>🚕 Uber / Ola / Taxi</span>
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-slate-200">
                      ₹{privateTaxiMin}–{privateTaxiMax}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Direct point-to-point</span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-slate-400 pt-2 border-t border-slate-800">
                  <div className="flex justify-between">
                    <span>• Base + Surge:</span>
                    <span>₹50–₹75</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Distance Rate:</span>
                    <span>₹14–17/km</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Tolls & Parking:</span>
                    <span>~₹30–₹50</span>
                  </div>
                </div>

                <div className="text-[10px] text-rose-400/90 bg-rose-500/10 p-1.5 rounded-lg border border-rose-500/20 text-center font-medium">
                  Most Expensive • Split in Squad of 3-4
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Summary Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-400" />
          <span>
            Total Door-to-Door Commute Time:{' '}
            <strong className="text-white font-extrabold">{formatDurationMinutes(totalCommuteMinutes)}</strong>
          </span>
        </div>
        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Tip: Use Delhi Metro Smart Card or DMRC Momentum 2.0 app for extra 10% discount!</span>
        </div>
      </div>
    </div>
  );
}

