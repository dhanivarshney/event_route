'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  X,
  GraduationCap,
  Building2,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  LogOut,
  Sparkles,
  BookOpen,
  Calendar,
  Layers,
  Edit3,
  Check
} from 'lucide-react';
import { StudentPersona } from '@/types';
import { storageAdapter } from '@/lib/storage';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePersona: StudentPersona | null;
}

export default function AuthModal({ isOpen, onClose, activePersona }: AuthModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(activePersona?.name || '');
  const [editCollege, setEditCollege] = useState(
    activePersona?.collegeName || ''
  );
  const [editBranch, setEditBranch] = useState(
    activePersona?.branchYear || ''
  );

  if (!isOpen) return null;

  const currentStudent: StudentPersona = activePersona || {
    id: 'student-session',
    name: 'New Student',
    avatar:
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&h=200&q=80',
    collegeName: 'Your College Campus',
    collegeShort: 'Campus',
    branchYear: 'Engineering Student',
    city: 'Delhi-NCR',
    homeLatitude: 28.6756,
    homeLongitude: 77.5028,
    homeLocationName: 'Delhi-NCR Base',
    interests: ['Hackathons', 'Coding Competition'],
    skills: [],
    preferredCategories: ['Hackathon', 'Coding Competition'],
    preferredModes: ['offline', 'hybrid'],
    maxTravelDurationMinutes: 90,
    maxDistanceKm: 50,
    budgetPreference: 'all',
    defaultSavedEventIds: []
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: StudentPersona = {
      ...currentStudent,
      name: editName.trim() || currentStudent.name,
      collegeName: editCollege.trim() || currentStudent.collegeName,
      branchYear: editBranch.trim() || currentStudent.branchYear,
      collegeShort: editCollege.split(' ')[0] || currentStudent.collegeShort
    };
    storageAdapter.setActivePersona(updated);
    setIsEditing(false);
  };

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('eventroute_active_persona');
      window.location.href = '/';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md anim-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden anim-scale-up">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-500/25 text-blue-200 border border-blue-400/30 mb-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-blue-300" />
              <span>Campus Student Identity</span>
            </div>
            <h3 className="text-xl font-extrabold text-white">
              Student Profile & Campus Base
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Deterministic feasibility and route coordination are calibrated for this identity.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Body */}
        <div className="p-6 space-y-6">
          {!isEditing ? (
            <>
              {/* Top Verified Student Card */}
              <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-blue-400/50 shadow-md shrink-0">
                  <Image
                    src={currentStudent.avatar}
                    alt={currentStudent.name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-extrabold text-slate-900 truncate">
                      {currentStudent.name}
                    </h4>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Active Student
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-blue-700 truncate">
                    {currentStudent.collegeName}
                  </p>

                  <p className="text-xs text-slate-500">
                    {currentStudent.branchYear}
                    {currentStudent.rollNo ? ` • Roll: ${currentStudent.rollNo}` : ''}
                  </p>
                </div>
              </div>

              {/* Transit & Feasibility Anchor */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Calibrated Campus Travel Anchor
                </h5>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{currentStudent.homeLocationName}</span>
                  </div>
                  <p className="text-slate-600 pl-6">
                    Departure estimates, DMRC connections, and clash calculations originate from this NCR base.
                  </p>
                </div>
              </div>

              {/* Verified Tech Stack Skills */}
              <div className="space-y-2">
                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Match Scoring Tech Stack
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {currentStudent.skills.length > 0 ? (
                    currentStudent.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500 italic">
                      No skills added yet — update them in your profile.
                    </span>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <Link
                  href="/profile"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-200" />
                  <span>Open Full AI Profile & Tech Matrix →</span>
                </Link>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setEditName(currentStudent.name);
                      setEditCollege(currentStudent.collegeName);
                      setEditBranch(currentStudent.branchYear);
                      setIsEditing(true);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Quick Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  College / Institution
                </label>
                <input
                  type="text"
                  required
                  value={editCollege}
                  onChange={(e) => setEditCollege(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  Branch & Academic Year
                </label>
                <input
                  type="text"
                  required
                  value={editBranch}
                  onChange={(e) => setEditBranch(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
