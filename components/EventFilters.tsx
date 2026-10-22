'use client';

import React from 'react';
import { Search, RotateCcw, Filter } from 'lucide-react';
import { EventCategory, EventMode } from '@/types';

interface EventFiltersProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  selectedMode: string;
  onModeChange: (mode: string) => void;
  freeOnly: boolean;
  onFreeOnlyChange: (free: boolean) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  onClearFilters: () => void;
  totalResults: number;
}

const CATEGORIES: EventCategory[] = [
  'Hackathon',
  'Coding Competition',
  'Technical Workshop',
  'Robotics',
  'Startup & Ideation',
  'Design Competition',
  'College Fest',
  'Conference'
];

export default function EventFilters({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedMode,
  onModeChange,
  freeOnly,
  onFreeOnlyChange,
  sortBy,
  onSortChange,
  onClearFilters,
  totalResults
}: EventFiltersProps) {
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedMode !== 'all' ||
    freeOnly ||
    sortBy !== 'date';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Top Search & Sorter Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by event title, college name, city, or tech stack (e.g. AI, AKGEC)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-slate-900 placeholder:text-slate-400"
          />
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2">
          <label htmlFor="event-sort-select" className="text-xs font-semibold text-slate-600 shrink-0">
            Sort by:
          </label>
          <select
            id="event-sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="date">Upcoming Date (Chronological)</option>
            <option value="match">Highest AI Match</option>
            <option value="deadline">Registration Deadline Approaching</option>
            <option value="distance">Nearest Distance from Base</option>
          </select>
        </div>
      </div>

      {/* Mode and Category Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <button
            onClick={() => onCategoryChange('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => onCategoryChange(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Mode & Free Toggle buttons */}
        <div className="flex items-center gap-3">
          {/* Mode selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            {(['all', 'offline', 'hybrid', 'online'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => onModeChange(mode)}
                className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                  selectedMode === mode ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                {mode === 'all' ? 'All Modes' : mode}
              </button>
            ))}
          </div>

          {/* Free Only Toggle */}
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 transition-colors">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => onFreeOnlyChange(e.target.checked)}
              className="w-3.5 h-3.5 text-blue-600 rounded-sm focus:ring-blue-500"
            />
            <span>Free Registration Only</span>
          </label>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <button
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Count Bar */}
      <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
        <span>
          Showing <strong className="text-slate-800">{totalResults}</strong> events in Delhi-NCR
        </span>
        <span className="text-[11px] text-slate-600">
          Tip: Distance calculated from your configured profile origin
        </span>
      </div>
    </div>
  );
}
