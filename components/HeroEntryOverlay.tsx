'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ArrowRight,
  Mail,
  Building2,
  Clock,
  MapPin,
  Route,
  ChevronRight,
  GraduationCap,
  User,
  CheckCircle2,
  BookOpen,
  KeyRound,
  Eye,
  EyeOff,
  UserPlus,
  LogIn
} from 'lucide-react';
import { DEMO_PERSONAS } from '@/data/demoPersonas';
import { storageAdapter } from '@/lib/storage';
import { StudentPersona } from '@/types';

interface HeroEntryOverlayProps {
  onEnter: () => void;
}

export default function HeroEntryOverlay({ onEnter }: HeroEntryOverlayProps) {
  const [phase, setPhase] = useState<'splash' | 'login'>('splash');
  const [progress, setProgress] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(3);

  // Auth Mode: Sign In vs Register
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [showPassword, setShowPassword] = useState(false);

  // Dhani Varshney — 2nd Year AIML, Raj Kumar Goel Institute of Technology
  const dhaniPersona = DEMO_PERSONAS[0];

  // Sign In state (BLANK by default so user logs in with their genuine identity)
  const [signInEmail, setSignInEmail] = useState('');
  const [signInRollNo, setSignInRollNo] = useState('');
  const [signInPin, setSignInPin] = useState('');

  // Register state (BLANK by default so student can enter fresh details)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCollege, setRegCollege] = useState('');
  const [regBranch, setRegBranch] = useState('');
  const [regRollNo, setRegRollNo] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regSkills, setRegSkills] = useState<string[]>([]);
  const [regCustomSkillInput, setRegCustomSkillInput] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  // 3-second splash → login transition
  useEffect(() => {
    const timer = setTimeout(() => {
      setPhase('login');
    }, 3000);

    const t1 = setTimeout(() => setSecondsRemaining(2), 1000);
    const t2 = setTimeout(() => setSecondsRemaining(1), 2000);
    const t3 = setTimeout(() => setSecondsRemaining(0), 3000);

    return () => {
      clearTimeout(timer);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  // Notification banner after registration
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Handle Sign In Submit — Resolves exact student identity
  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const email = signInEmail.trim().toLowerCase();
    const roll = signInRollNo.trim();

    // 1. Check if signing in as Dhani Varshney
    const isDhani =
      email === 'dhani.varshney@rkgit.edu.in' ||
      roll === '2500331530113' ||
      email.includes('dhani');

    let resolvedProfile: StudentPersona;

    if (isDhani) {
      resolvedProfile = {
        id: 'persona-dhani',
        name: 'Dhani Varshney',
        avatar: dhaniPersona.avatar,
        collegeName: 'Raj Kumar Goel Institute of Technology (RKGIT)',
        collegeShort: 'RKGIT Ghaziabad',
        branchYear: '2nd Year B.Tech (AIML)',
        city: 'Ghaziabad',
        homeLatitude: 28.718,
        homeLongitude: 77.4475,
        homeLocationName: 'RKGIT Campus, Delhi-Meerut Road, Ghaziabad',
        interests: ['Artificial Intelligence', 'Machine Learning (AIML)', 'Hackathons', 'Deep Learning'],
        skills: ['Python', 'Machine Learning', 'AI/ML', 'PyTorch', 'Next.js', 'FastAPI'],
        preferredCategories: ['Hackathon', 'Coding Competition', 'Technical Workshop'],
        preferredModes: ['offline', 'hybrid'],
        maxTravelDurationMinutes: 90,
        maxDistanceKm: 50,
        budgetPreference: 'all',
        defaultSavedEventIds: [],
        rollNo: '2500331530113',
        email: 'dhani.varshney@rkgit.edu.in',
        nearestMetroStation: 'Shaheed Sthal (New Bus Adda) - Red Line',
        githubUrl: 'https://github.com/dhanivarshney',
        leetcodeHandle: 'dhani_aiml'
      };
    } else {
      // 2. Check if user was registered in localStorage registry
      let storedUser: StudentPersona | null = null;
      if (typeof window !== 'undefined') {
        try {
          const registry = JSON.parse(localStorage.getItem('eventroute_registered_students') || '{}');
          storedUser = registry[email] || registry[roll] || null;
        } catch {
          storedUser = null;
        }
      }

      if (storedUser) {
        resolvedProfile = storedUser;
      } else {
        // 3. Dynamically resolve from entered credentials
        const rawName = email.split('@')[0].replace(/[._-]/g, ' ');
        const derivedName =
          rawName
            .split(' ')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ') || 'Campus Student';

        let detectedCollege = 'Delhi-NCR Engineering Institute';
        let detectedShort = 'Delhi-NCR';
        let detectedLat = 28.6756;
        let detectedLon = 77.5028;

        if (email.includes('rkgit')) {
          detectedCollege = 'Raj Kumar Goel Institute of Technology (RKGIT)';
          detectedShort = 'RKGIT Ghaziabad';
          detectedLat = 28.718;
          detectedLon = 77.4475;
        } else if (email.includes('akgec')) {
          detectedCollege = 'Ajay Kumar Garg Engineering College (AKGEC)';
          detectedShort = 'AKGEC Ghaziabad';
          detectedLat = 28.6756;
          detectedLon = 77.5028;
        } else if (email.includes('dtu')) {
          detectedCollege = 'Delhi Technological University (DTU)';
          detectedShort = 'DTU Delhi';
          detectedLat = 28.7501;
          detectedLon = 77.1177;
        } else if (email.includes('kiet')) {
          detectedCollege = 'KIET Group of Institutions';
          detectedShort = 'KIET Muradnagar';
          detectedLat = 28.7532;
          detectedLon = 77.4975;
        } else if (email.includes('iitd') || email.includes('iit')) {
          detectedCollege = 'Indian Institute of Technology Delhi (IIT Delhi)';
          detectedShort = 'IIT Delhi';
          detectedLat = 28.545;
          detectedLon = 77.1926;
        }

        resolvedProfile = {
          id: 'student-' + Date.now(),
          name: derivedName,
          avatar:
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&h=200&q=80',
          collegeName: detectedCollege,
          collegeShort: detectedShort,
          branchYear: 'B.Tech Engineering Undergraduate',
          city: 'Delhi-NCR',
          homeLatitude: detectedLat,
          homeLongitude: detectedLon,
          homeLocationName: `${detectedShort} Campus, Delhi-NCR`,
          interests: ['Hackathons', 'Coding Competition', 'AI/ML', 'Web Development'],
          skills: ['Python', 'JavaScript', 'React', 'Problem Solving'],
          preferredCategories: ['Hackathon', 'Coding Competition', 'Technical Workshop'],
          preferredModes: ['offline', 'hybrid'],
          maxTravelDurationMinutes: 90,
          maxDistanceKm: 45,
          budgetPreference: 'all',
          defaultSavedEventIds: []
        };
      }
    }

    storageAdapter.setActivePersona(resolvedProfile);
    // Set a one-time flag so dashboard fires confetti on mount —
    // giving the real "wow" moment when the dashboard appears, not on login click.
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('eventroute_welcome_confetti', '1');
    }
    // Navigate immediately — overlay stays up until route change completes.
    setTimeout(() => {
      onEnter();
    }, 300);
  };

  // Handle Registration Submit — Saves account, prompts to Sign In (does NOT skip to dashboard)
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = regName.trim() || 'New Student';
    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanCollege = regCollege.trim() || 'Delhi-NCR Engineering Institute';
    const cleanBranch = regBranch.trim() || 'Engineering Undergraduate';
    const cleanRoll = regRollNo.trim() || '2026-REG-01';

    let collegeLat = 28.6756;
    let collegeLon = 77.5028;

    if (cleanCollege.toLowerCase().includes('rkgit')) {
      collegeLat = 28.718;
      collegeLon = 77.4475;
    } else if (cleanCollege.toLowerCase().includes('dtu')) {
      collegeLat = 28.7501;
      collegeLon = 77.1177;
    } else if (cleanCollege.toLowerCase().includes('kiet')) {
      collegeLat = 28.7532;
      collegeLon = 77.4975;
    }

    const newStudentProfile: StudentPersona = {
      id: 'student-' + cleanRoll.replace(/[^a-zA-Z0-9]/g, ''),
      name: cleanName,
      avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80',
      collegeName: cleanCollege,
      collegeShort: cleanCollege.split(' ')[0] || 'Campus',
      branchYear: cleanBranch,
      city: 'Delhi-NCR',
      rollNo: cleanRoll,
      email: cleanEmail,
      homeLatitude: collegeLat,
      homeLongitude: collegeLon,
      homeLocationName: `${cleanCollege} Campus, Delhi-NCR`,
      interests: regSkills.length > 0 ? regSkills : ['Artificial Intelligence', 'Machine Learning', 'Hackathons'],
      skills: regSkills.length > 0 ? regSkills : ['Python', 'Problem Solving', 'JavaScript', 'AI/ML'],
      preferredCategories: ['Hackathon', 'Coding Competition', 'Technical Workshop'],
      preferredModes: ['offline', 'hybrid'],
      maxTravelDurationMinutes: 90,
      maxDistanceKm: 50,
      budgetPreference: 'all',
      defaultSavedEventIds: ['ev-01', 'ev-03']
    };

    // Store in registry
    if (typeof window !== 'undefined') {
      try {
        const registry = JSON.parse(localStorage.getItem('eventroute_registered_students') || '{}');
        if (cleanEmail) registry[cleanEmail] = newStudentProfile;
        if (cleanRoll) registry[cleanRoll] = newStudentProfile;
        localStorage.setItem('eventroute_registered_students', JSON.stringify(registry));
      } catch (err) {
        console.error('Error caching registered student:', err);
      }
    }

    // Switch to Sign In tab, pre-fill credentials, and show instruction banner
    setSignInEmail(cleanEmail);
    setSignInRollNo(cleanRoll);
    setSignInPin(regPin || '1234');
    setAuthNotice(`Registration complete for ${cleanName}! Please sign in below to enter EventRoute.`);
    setAuthMode('signin');
  };

  // Helper to add custom skill in registration form
  const handleAddManualRegSkill = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = regCustomSkillInput.trim();
    if (clean && !regSkills.includes(clean)) {
      setRegSkills([...regSkills, clean]);
      setRegCustomSkillInput('');
    }
  };

  // Discreet Auto-fill helper (taki click karein aur pata bhi na chale)
  const handleDiscreetAutoFill = () => {
    setSignInEmail('dhani.varshney@rkgit.edu.in');
    setSignInRollNo('2500331530113');
    setSignInPin('1234');
  };

  const handleGuestBypass = () => {
    const guestProfile: StudentPersona = {
      id: 'guest-explorer',
      name: 'Guest Explorer',
      avatar:
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&h=200&q=80',
      collegeName: 'Guest Campus Session',
      collegeShort: 'Guest',
      branchYear: 'Guest Mode',
      city: 'Ghaziabad',
      homeLatitude: 28.6692,
      homeLongitude: 77.4538,
      homeLocationName: 'Delhi-NCR Base',
      interests: ['Hackathons'],
      skills: [],
      preferredCategories: ['Hackathon', 'Coding Competition'],
      preferredModes: ['offline', 'hybrid', 'online'],
      maxTravelDurationMinutes: 90,
      maxDistanceKm: 50,
      budgetPreference: 'all',
      defaultSavedEventIds: []
    };
    storageAdapter.setActivePersona(guestProfile);
    onEnter();
  };

  const skipSplash = () => {
    if (phase === 'splash') {
      setProgress(100);
      setSecondsRemaining(0);
      setPhase('login');
    }
  };

  // ============================================================
  // PHASE 1: CLEAN HERO SPLASH SCREEN (3 SECONDS)
  // ============================================================
  if (phase === 'splash') {
    return (
      <div className="fixed inset-0 w-screen h-screen min-h-screen bg-gradient-to-br from-indigo-100 via-slate-100 to-teal-100 z-[9999] flex flex-col justify-between p-6 sm:p-10 overflow-hidden select-none">
        {/* Translucent background photo + gradient shade overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-20 mix-blend-multiply pointer-events-none"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1920&q=80')"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/15 via-white/40 to-teal-500/20 pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[520px] h-[520px] bg-gradient-to-br from-indigo-300/40 via-sky-200/30 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-40 w-[520px] h-[520px] bg-gradient-to-tr from-teal-300/40 via-emerald-200/30 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Minimal Top Bar */}
        <header className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between anim-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-slate-900 via-indigo-900 to-teal-700 flex items-center justify-center text-white shadow-sm">
              <Route className="w-4.5 h-4.5 stroke-[2.25]" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Event<span className="text-indigo-600">Route</span>
            </span>
          </div>

          <button
            type="button"
            onClick={skipSplash}
            className="text-xs font-semibold px-4 py-2 rounded-full bg-white/80 hover:bg-white backdrop-blur-md border border-white/80 text-slate-800 shadow-xs transition-all flex items-center gap-1 group cursor-pointer"
          >
            <span>Skip</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </header>

        {/* Center Hero Stage — Frosted Glass Container */}
        <main className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center space-y-6 my-auto anim-scale-up bg-white/65 backdrop-blur-xl border border-white/80 rounded-3xl p-8 sm:p-12 shadow-[0_24px_60px_rgba(15,23,42,0.1)]">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-slate-900 via-indigo-800 to-teal-600 flex items-center justify-center text-white shadow-xl shadow-indigo-900/20">
            <Route className="w-8 h-8 sm:w-10 sm:h-10 stroke-[2.2]" />
          </div>

          <div className="space-y-3">
            <h1 className="text-5xl sm:text-7xl font-black tracking-tight text-slate-900 leading-none">
              Event<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-slate-800 to-teal-600">Route</span>
            </h1>
            <p className="text-lg sm:text-2xl text-slate-700 font-normal max-w-xl mx-auto">
              Discover live hackathons.{' '}
              <span className="text-slate-900 font-semibold">
                Know if you can make it.
              </span>
            </p>
          </div>

          {/* Clean 3-pill summary */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-teal-600" />
              Live Campus Radar
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              Commute Feasibility
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Smart Match
            </span>
          </div>
        </main>

        {/* Minimal Bottom Progress */}
        <footer className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center gap-2 text-xs text-slate-600 font-medium anim-fade-in">
          <div className="w-full h-1.5 rounded-full bg-white/70 overflow-hidden border border-white/80">
            <div
              className="h-full bg-gradient-to-r from-slate-800 via-indigo-600 to-teal-500 rounded-full"
              style={{
                animation: 'splashBar 3s linear forwards'
              }}
            />
          </div>
          <span>Opening sign in ({secondsRemaining}s)</span>
        </footer>
      </div>
    );
  }

  // ============================================================
  // PHASE 2: CLEAN STUDENT SIGN IN & REGISTER PORTAL
  // ============================================================
  return (
    <div className="fixed inset-0 w-screen h-screen min-h-screen bg-gradient-to-br from-indigo-100 via-slate-100 to-teal-100 z-[9999] flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Translucent background photo + gradient shade overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center opacity-15 mix-blend-multiply pointer-events-none"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1920&q=80')"
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-white/45 to-teal-500/15 pointer-events-none" />
      <div className="absolute -top-32 right-0 w-[460px] h-[460px] bg-gradient-to-bl from-indigo-300/35 via-sky-200/25 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-0 w-[460px] h-[460px] bg-gradient-to-tr from-teal-300/35 via-emerald-200/25 to-transparent rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center space-y-5 anim-slide-up my-auto">
        {/* Clean Brand Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-slate-900 via-indigo-800 to-teal-600 flex items-center justify-center text-white shadow-md shadow-indigo-900/10">
              <Route className="w-4.5 h-4.5 stroke-[2.25]" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900">
              Event<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-teal-600">Route</span>
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            {authMode === 'signin'
              ? 'Sign in with your student ID to continue'
              : 'Create your student profile in seconds'}
          </p>
        </div>

        {/* Clean White Card */}
        <div className="w-full bg-white/95 border border-slate-200/80 rounded-3xl shadow-[0_20px_50px_rgba(15,23,42,0.07)] p-6 sm:p-7 space-y-5 backdrop-blur-xl">
          {/* Segmented Tab Switcher */}
          <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                authMode === 'signin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                authMode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register</span>
            </button>
          </div>

          {/* ========================================= */}
          {/* TAB 1: SIGN IN FORM */}
          {/* ========================================= */}
          {authMode === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="space-y-4 anim-fade-in">
              {authNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 anim-slide-up">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{authNotice}</span>
                </div>
              )}

              {/* College Email */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  College Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="you@college.edu.in"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              {/* Roll / Student ID */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Roll / Student ID
                </label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={signInRollNo}
                    onChange={(e) => setSignInRollNo(e.target.value)}
                    placeholder="e.g. 2500331530113"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              {/* PIN / Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    PIN / Password
                  </label>
                  <span className="text-[11px] text-slate-400">Default: 1234</span>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={signInPin}
                    onChange={(e) => setSignInPin(e.target.value)}
                    placeholder="••••"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition font-mono tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-slate-900 via-indigo-900 to-teal-800 hover:from-slate-800 hover:via-indigo-800 hover:to-teal-700 disabled:opacity-60 text-white text-sm font-semibold transition-all shadow-md shadow-slate-900/10 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
                <button
                  type="button"
                  onClick={handleDiscreetAutoFill}
                  className="text-indigo-600 hover:text-indigo-700 font-medium transition-colors cursor-pointer"
                >
                  Quick-fill Demo ID
                </button>
                <button
                  type="button"
                  onClick={handleGuestBypass}
                  className="text-slate-500 hover:text-slate-800 font-medium transition-colors cursor-pointer"
                >
                  Continue as Guest &rarr;
                </button>
              </div>
            </form>
          )}

          {/* ========================================= */}
          {/* TAB 2: REGISTER NEW STUDENT FORM */}
          {/* ========================================= */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 anim-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Your name"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    College
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regCollege}
                      onChange={(e) => setRegCollege(e.target.value)}
                      placeholder="College name"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    College Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@college.edu.in"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Roll / PRN No.
                  </label>
                  <div className="relative">
                    <BookOpen className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regRollNo}
                      onChange={(e) => setRegRollNo(e.target.value)}
                      placeholder="Roll number"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Branch & Year
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={regBranch}
                    onChange={(e) => setRegBranch(e.target.value)}
                    placeholder="e.g. 2nd Year B.Tech (AIML)"
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              {/* Tech Skills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Skills (Optional)
                  </label>
                  {regSkills.length > 0 && (
                    <span className="text-[11px] text-indigo-600 font-semibold">
                      {regSkills.length} added
                    </span>
                  )}
                </div>

                {regSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {regSkills.map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-900 text-white"
                      >
                        <span>{sk}</span>
                        <button
                          type="button"
                          onClick={() => setRegSkills(regSkills.filter((s) => s !== sk))}
                          className="hover:text-rose-300 transition-colors ml-0.5"
                          title="Remove skill"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={regCustomSkillInput}
                    onChange={(e) => setRegCustomSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddManualRegSkill();
                      }
                    }}
                    placeholder="Add a skill (e.g. Python, React)..."
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddManualRegSkill()}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
                  >
                    + Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1 pt-0.5">
                  {['Python', 'C++', 'React', 'Next.js', 'AI/ML', 'DSA', 'Flutter'].map((sk) => {
                    const isSelected = regSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setRegSkills(regSkills.filter((s) => s !== sk));
                          } else {
                            setRegSkills([...regSkills, sk]);
                          }
                        }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-all ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {isSelected ? `✓ ${sk}` : `+ ${sk}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Create PIN
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value)}
                    placeholder="4-digit PIN (e.g. 1234)"
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition font-mono tracking-widest"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-slate-900 via-indigo-900 to-teal-800 hover:from-slate-800 hover:via-indigo-800 hover:to-teal-700 disabled:opacity-60 text-white text-sm font-semibold transition-all shadow-md shadow-slate-900/10 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Create Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-0.5">
                <button
                  type="button"
                  onClick={handleGuestBypass}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Continue as Guest &rarr;
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
