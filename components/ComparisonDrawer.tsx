'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Layers, X, ArrowRight, Trash2 } from 'lucide-react';
import { storageAdapter } from '@/lib/storage';
import { EventRecord } from '@/types';
import { getCachedActiveLiveEvents } from '@/lib/liveEventsClient';
import { filterActiveEvents } from '@/lib/dateUtils';

export default function ComparisonDrawer() {
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeEvents, setActiveEvents] = useState<EventRecord[]>([]);

  useEffect(() => {
    setActiveEvents(filterActiveEvents(getCachedActiveLiveEvents(), Date.now()));
    const update = () => {
      setActiveEvents(filterActiveEvents(getCachedActiveLiveEvents(), Date.now()));
      const ids = storageAdapter.getCompareIds();
      setCompareIds(ids);
      if (ids.length > 0) {
        setIsOpen(true);
      }
    };

    update();
    window.addEventListener('eventroute_compare_updated', update);
    return () => window.removeEventListener('eventroute_compare_updated', update);
  }, []);

  if (compareIds.length === 0 || !isOpen) return null;

  const compareEvents: EventRecord[] = compareIds
    .map((id) => activeEvents.find((e) => e.id === id))
    .filter((e): e is EventRecord => e !== undefined);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 max-w-sm sm:max-w-md w-full animate-in slide-in-from-bottom duration-300">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-400" />
          <h4 className="font-bold text-sm">
            Event Comparison Tray ({compareEvents.length}/3)
          </h4>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => storageAdapter.clearCompare()}
            title="Clear comparison selection"
            className="p-1 hover:text-rose-400 transition-colors text-slate-400"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:text-white transition-colors text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Selected events list */}
      <div className="py-3 space-y-2">
        {compareEvents.map((ev) => (
          <div
            key={ev.id}
            className="flex items-center justify-between bg-slate-800/80 p-2 rounded-xl text-xs gap-2 border border-slate-700/60"
          >
            <div className="truncate">
              <span className="font-semibold text-slate-200 block truncate">{ev.title}</span>
              <span className="text-[11px] text-slate-400 block truncate">
                {ev.collegeName} • {ev.city}
              </span>
            </div>
            <button
              onClick={() => storageAdapter.toggleCompare(ev.id)}
              className="text-slate-400 hover:text-rose-400 p-1 shrink-0"
              title="Remove from comparison"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="pt-2 flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-400">Select up to 3 events</span>
        <Link
          href="/compare"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition-all shadow-xs"
        >
          <span>Compare Side-by-Side</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
