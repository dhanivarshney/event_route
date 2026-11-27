'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { EventRecord } from '@/types';

// Fix standard Leaflet default icon paths in Next.js bundlers
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const OriginIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const SelectedIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface LeafletMapProps {
  events?: EventRecord[];
  selectedEventId?: string;
  onSelectEvent?: (event: EventRecord) => void;
  originCoords?: { latitude: number; longitude: number; label?: string };
  routePolyline?: [number, number][]; // [lat, lng] array
  center?: [number, number];
  zoom?: number;
  height?: string;
  onMapMoveEnd?: (center: { lat: number; lng: number }, bounds: { north: number; south: number; east: number; west: number }) => void;
  disableAutoFitBounds?: boolean;
}

export default function LeafletMap({
  events = [],
  selectedEventId,
  onSelectEvent,
  originCoords,
  routePolyline,
  center = [28.62, 77.35], // Center of Delhi-NCR/Ghaziabad
  zoom = 10,
  height = '500px',
  onMapMoveEnd,
  disableAutoFitBounds = false
}: LeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const prevEventsKeyRef = useRef<string>('');
  const onMapMoveEndRef = useRef(onMapMoveEnd);
  onMapMoveEndRef.current = onMapMoveEnd;

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: center,
      zoom: zoom,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true
    });

    // Clean OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Only fire onMapMoveEnd on real user drag (not programmatic flyTo or scroll-wheel zoom)
    map.on('dragend', () => {
      if (onMapMoveEndRef.current) {
        const c = map.getCenter();
        const b = map.getBounds();
        onMapMoveEndRef.current(
          { lat: c.lat, lng: c.lng },
          { north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() }
        );
      }
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync center only when auto-centering is enabled (i.e. user hasn't manually panned/scrolled)
  const centerLat = center?.[0];
  const centerLng = center?.[1];
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || centerLat === undefined || centerLng === undefined) return;
    if (disableAutoFitBounds) return;
    const current = map.getCenter();
    const dist = Math.hypot(current.lat - centerLat, current.lng - centerLng);
    if (dist > 0.08) {
      map.flyTo([centerLat, centerLng], zoom || 11, { duration: 0.8 });
    }
  }, [centerLat, centerLng, zoom, disableAutoFitBounds]);

  // Update Markers when events or selectedEventId changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    const bounds = L.latLngBounds([]);

    // 1. Add Origin Marker if present
    if (originCoords) {
      const originMarker = L.marker([originCoords.latitude, originCoords.longitude], {
        icon: OriginIcon,
        title: originCoords.label || 'Your Departure Origin'
      });
      originMarker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 13px; line-height: 1.4;">
          <strong style="color: #15803d;">Departure Origin</strong><br/>
          ${originCoords.label || 'Your selected departure location'}
        </div>
      `);
      markersLayer.addLayer(originMarker);
      bounds.extend([originCoords.latitude, originCoords.longitude]);
    }

    // 2. Add Event Markers
    events.forEach((ev) => {
      if (!ev.latitude || !ev.longitude) return;
      const isSelected = ev.id === selectedEventId;
      const marker = L.marker([ev.latitude, ev.longitude], {
        icon: isSelected ? SelectedIcon : DefaultIcon,
        title: ev.title
      });

      marker.bindPopup(`
        <div style="font-family: sans-serif; min-width: 180px; max-width: 240px; font-size: 13px; line-height: 1.4;">
          <span style="font-size: 10px; font-weight: 700; color: #2563eb; text-transform: uppercase;">${ev.category}</span>
          <h4 style="margin: 3px 0; font-size: 14px; font-weight: 700; color: #0f172a;">${ev.title}</h4>
          <p style="margin: 2px 0 6px; font-size: 11px; color: #475569;">${ev.collegeName}</p>
          <div style="display: flex; gap: 4px; font-size: 11px; font-weight: 600; color: #1e293b;">
            <span>📍 ${ev.city}</span>
          </div>
          <a href="/events/${ev.id}" style="display: block; margin-top: 8px; font-size: 11px; font-weight: 600; color: #2563eb; text-decoration: underline;">
            View Event Details &rarr;
          </a>
        </div>
      `);

      marker.on('click', () => {
        if (onSelectEvent) onSelectEvent(ev);
      });

      markersLayer.addLayer(marker);
      bounds.extend([ev.latitude, ev.longitude]);
    });

    // 3. Render Route Polyline if present
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    if (routePolyline && routePolyline.length > 0) {
      const poly = L.polyline(routePolyline, {
        color: '#3b82f6',
        weight: 5,
        opacity: 0.85,
        lineJoin: 'round'
      }).addTo(map);
      routeLayerRef.current = poly;
      bounds.extend(poly.getBounds());
    }

    // Only fit map to markers if routePolyline is present, or if events span a tight local radius (< 150km)
    // Avoid fitting national markers (e.g. Mumbai + Delhi) which causes the camera to center in Madhya Pradesh/Indore!
    const eventsKey = events.map(e => e.id).join(',');
    if (!disableAutoFitBounds && bounds.isValid() && (prevEventsKeyRef.current !== eventsKey || (routePolyline && routePolyline.length > 0))) {
      prevEventsKeyRef.current = eventsKey;
      
      if (routePolyline && routePolyline.length > 0) {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      } else {
        // Check span: If span is too wide (across entire nation > 2 degrees lat/lng), center on user's target city instead
        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();
        const latSpan = Math.abs(northEast.lat - southWest.lat);
        const lngSpan = Math.abs(northEast.lng - southWest.lng);

        if (latSpan <= 1.5 && lngSpan <= 1.5) {
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
        } else if (centerLat !== undefined && centerLng !== undefined) {
          // If nationwide events are present, stay focused on target city rather than zooming out to central India!
          map.setView([centerLat, centerLng], zoom || 11);
        }
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, selectedEventId, originCoords, routePolyline, disableAutoFitBounds]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
      <div ref={mapContainerRef} style={{ height: height, width: '100%' }} />
    </div>
  );
}
