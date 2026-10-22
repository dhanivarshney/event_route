import {
  SavedEventItem,
  UserPreferences,
  TravelCoordination,
  SavedEventStatus,
  StudentPersona
} from '../types';
import { DEFAULT_USER_PREFERENCES } from './recommendationEngine';

const STORAGE_KEYS = {
  PREFERENCES: 'eventroute_user_preferences',
  SAVED_EVENTS: 'eventroute_saved_events',
  COMPARE_IDS: 'eventroute_compare_ids',
  COORDINATIONS: 'eventroute_travel_coordinations'
};

export const storageAdapter = {
  getPreferences(): UserPreferences {
    if (typeof window === 'undefined') return DEFAULT_USER_PREFERENCES;
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
      return stored ? JSON.parse(stored) : DEFAULT_USER_PREFERENCES;
    } catch {
      return DEFAULT_USER_PREFERENCES;
    }
  },

  savePreferences(prefs: UserPreferences): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
      window.dispatchEvent(new Event('eventroute_preferences_updated'));
    } catch (e) {
      console.error('Failed to save preferences:', e);
    }
  },

  getSavedEvents(): SavedEventItem[] {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SAVED_EVENTS);
      if (!stored) return [];
      const list: SavedEventItem[] = JSON.parse(stored);
      // Clean out legacy demo IDs (e.g. 'ev-01', 'ev-09', 'ev-03') that don't exist in live SEED_EVENTS
      const { SEED_EVENTS } = require('@/data/seedEvents');
      const validList = list.filter((item) => 
        item && item.eventId && (
          SEED_EVENTS.some((se: any) => se.id === item.eventId) || 
          item.eventId.startsWith('real-') || 
          item.eventId.startsWith('unstop-')
        )
      );
      if (validList.length !== list.length) {
        localStorage.setItem(STORAGE_KEYS.SAVED_EVENTS, JSON.stringify(validList));
      }
      return validList;
    } catch {
      return [];
    }
  },

  saveEvent(eventId: string, status: SavedEventStatus = 'interested'): void {
    if (typeof window === 'undefined') return;
    try {
      const current = this.getSavedEvents();
      const existingIdx = current.findIndex((item) => item.eventId === eventId);
      if (existingIdx >= 0) {
        current[existingIdx].status = status;
      } else {
        current.push({
          eventId,
          status,
          savedAt: new Date().toISOString()
        });
      }
      localStorage.setItem(STORAGE_KEYS.SAVED_EVENTS, JSON.stringify(current));
      window.dispatchEvent(new Event('eventroute_saved_events_updated'));
    } catch (e) {
      console.error('Failed to save event:', e);
    }
  },

  removeSavedEvent(eventId: string): void {
    if (typeof window === 'undefined') return;
    try {
      const current = this.getSavedEvents().filter((item) => item.eventId !== eventId);
      localStorage.setItem(STORAGE_KEYS.SAVED_EVENTS, JSON.stringify(current));
      window.dispatchEvent(new Event('eventroute_saved_events_updated'));
    } catch (e) {
      console.error('Failed to remove saved event:', e);
    }
  },

  isEventSaved(eventId: string): boolean {
    return this.getSavedEvents().some((item) => item.eventId === eventId);
  },

  getCompareIds(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.COMPARE_IDS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  toggleCompare(eventId: string): { added: boolean; list: string[] } {
    if (typeof window === 'undefined') return { added: false, list: [] };
    try {
      let current = this.getCompareIds();
      let added = false;
      if (current.includes(eventId)) {
        current = current.filter((id) => id !== eventId);
      } else {
        if (current.length >= 3) {
          // Keep maximum 3 items for side-by-side comparison
          current.shift();
        }
        current.push(eventId);
        added = true;
      }
      localStorage.setItem(STORAGE_KEYS.COMPARE_IDS, JSON.stringify(current));
      window.dispatchEvent(new Event('eventroute_compare_updated'));
      return { added, list: current };
    } catch {
      return { added: false, list: [] };
    }
  },

  clearCompare(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEYS.COMPARE_IDS);
    window.dispatchEvent(new Event('eventroute_compare_updated'));
  },

  getCoordinations(eventId?: string): TravelCoordination[] {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.COORDINATIONS);
      const list: TravelCoordination[] = stored ? JSON.parse(stored) : [];
      return eventId ? list.filter((c) => c.eventId === eventId) : list;
    } catch {
      return [];
    }
  },

  getActivePersona(): StudentPersona | null {
    if (typeof window === 'undefined') return null;
    try {
      const stored = localStorage.getItem('eventroute_active_persona');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  setActivePersona(persona: StudentPersona): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('eventroute_active_persona', JSON.stringify(persona));
      // Sync into preferences so match engine updates immediately
      this.savePreferences({
        interests: persona.interests,
        skills: persona.skills,
        preferredCategories: persona.preferredCategories,
        preferredModes: persona.preferredModes,
        maxTravelDurationMinutes: persona.maxTravelDurationMinutes,
        maxDistanceKm: persona.maxDistanceKm,
        budgetPreference: persona.budgetPreference,
        experienceLevel: 'all',
        homeLocationName: persona.homeLocationName,
        homeLatitude: persona.homeLatitude,
        homeLongitude: persona.homeLongitude
      });

      window.dispatchEvent(new Event('eventroute_persona_updated'));
    } catch (e) {
      console.error('Failed to set active persona:', e);
    }
  },

  clearActivePersona(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('eventroute_active_persona');
    window.dispatchEvent(new Event('eventroute_persona_updated'));
  }
};

