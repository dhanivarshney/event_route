'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { EventRecord } from '@/types';

// Dynamically import LeafletMap with SSR disabled to avoid 'window is not defined' errors
const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] bg-slate-100 rounded-2xl flex flex-col items-center justify-center text-slate-600 border border-slate-200 animate-pulse">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
      <span className="text-sm font-semibold">Loading Interactive Route & Venue Map...</span>
      <span className="text-xs text-slate-600 mt-1">Grounded with OpenStreetMap & OSRM</span>
    </div>
  )
});

interface MapWrapperProps {
  events?: EventRecord[];
  selectedEventId?: string;
  onSelectEvent?: (event: EventRecord) => void;
  originCoords?: { latitude: number; longitude: number; label?: string };
  routePolyline?: [number, number][];
  center?: [number, number];
  zoom?: number;
  height?: string;
  onMapMoveEnd?: (center: { lat: number; lng: number }, bounds: { north: number; south: number; east: number; west: number }) => void;
  disableAutoFitBounds?: boolean;
}

export default function MapWrapper(props: MapWrapperProps) {
  return <LeafletMap {...props} />;
}
