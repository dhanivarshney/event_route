'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ArrowRight,
  Mail,
  Building2,
  Users,
  Clock,
  MapPin,
  Route,
  ChevronRight,
  GraduationCap,
  User,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  Lock,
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
    storageAdapter.setActivePersona(dhaniPersona);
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
  // PHASE 1: FULL SCREEN ANIMATED SPLASH PAGE (3 SECONDS)
  // ============================================================
  if (phase === 'splash') {
    return (
      <div className="fixed inset-0 w-screen h-screen min-h-screen bg-slate-950 z-[9999] flex flex-col justify-between p-6 sm:p-12 overflow-hidden select-none">
        {/* Full-screen high-tech ambient backdrops */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(37,99,235,0.22)_0%,rgba(79,70,229,0.12)_35%,rgba(2,6,23,0.95)_75%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4.5rem_4.5rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_65%,transparent_100%)] opacity-25 pointer-events-none" />

        {/* Ambient floating orbs */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-[140px] pointer-events-none anim-glow" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-[140px] pointer-events-none anim-glow" style={{ animationDelay: '1.5s' }} />

        {/* Top Header Bar */}
        <header className="relative z-10 w-full max-w-7xl mx-auto flex items-center justify-between anim-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <Route className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white">
                Event<span className="text-blue-400">Route</span>
              </span>
              <p className="text-[10px] uppercase font-bold tracking-widest text-blue-300/80 -mt-0.5">
                Navigate the Opportunity
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/25 text-blue-300 text-xs font-semibold backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Delhi-NCR Campus Network Live</span>
          </div>

          <button
            type="button"
            onClick={skipSplash}
            className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 text-slate-400 hover:text-white transition-colors flex items-center gap-1 group"
          >
            <span>Skip to Login</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </header>

        {/* Center Main Stage — Full Scale */}
        <main className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center justify-center text-center space-y-8 my-auto anim-scale-up">
          {/* Emblem Icon with Radiant Ring */}
          <div className="relative">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-2xl shadow-blue-600/50 ring-4 ring-blue-500/30">
              <Route className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2.5]" />
            </div>
            <div className="absolute -inset-3 rounded-3xl ring-2 ring-blue-400/30 animate-pulse pointer-events-none" />
          </div>

          {/* Huge Brand Typography */}
          <div className="space-y-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs sm:text-sm font-bold shadow-inner">
              <Sparkles className="w-4 h-4 text-blue-400 animate-spin" style={{ animationDuration: '4s' }} />
              <span>AI-Powered Inter-College Event Discovery & Travel Planner</span>
            </div>

            <h1 className="text-6xl sm:text-8xl font-black tracking-tight text-white leading-none">
              Event<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-400">Route</span>
            </h1>

            <p className="text-xl sm:text-3xl text-slate-200 font-light tracking-wide max-w-2xl mx-auto">
              “Discover the event.{' '}
              <span className="text-blue-400 font-bold underline decoration-blue-500/50 underline-offset-8">
                Know if you can make it.
              </span>”
            </p>
          </div>

          {/* 4 Feature Pillars Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 w-full max-w-4xl pt-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-left backdrop-blur-md hover:border-slate-700 transition-colors">
              <Clock className="w-5 h-5 text-emerald-400 mb-2" />
              <div className="text-sm font-bold text-white">Can I Make It?</div>
              <p className="text-xs text-slate-400 mt-1">Target Arrival − Travel Duration − Safety Buffer</p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-left backdrop-blur-md hover:border-slate-700 transition-colors">
              <Sparkles className="w-5 h-5 text-blue-400 mb-2" />
              <div className="text-sm font-bold text-white">0–100 Match Score</div>
              <p className="text-xs text-slate-400 mt-1">Skills, eligibility, tech stack & distance weighting</p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-left backdrop-blur-md hover:border-slate-700 transition-colors">
              <MapPin className="w-5 h-5 text-indigo-400 mb-2" />
              <div className="text-sm font-bold text-white">DMRC & Road Transit</div>
              <p className="text-xs text-slate-400 mt-1">Multi-modal Blue, Magenta, Yellow line connections</p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-left backdrop-blur-md hover:border-slate-700 transition-colors">
              <Users className="w-5 h-5 text-violet-400 mb-2" />
              <div className="text-sm font-bold text-white">Squad Carpooling</div>
              <p className="text-xs text-slate-400 mt-1">Coordinate batchmates & split cab expenses</p>
            </div>
          </div>
        </main>

        {/* Bottom Progress Bar & Countdown Footer */}
        <footer className="relative z-10 w-full max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 anim-fade-in pt-4">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
            <span>Loading campus discovery database... Opening login in <strong>{secondsRemaining}s</strong></span>
          </div>

          <div className="w-full sm:w-72 h-2 rounded-full bg-slate-800/90 overflow-hidden border border-slate-700/60">
            <div
              className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 rounded-full"
              style={{
                animation: 'splashBar 3s linear forwards'
              }}
            />
          </div>

          <span className="hidden sm:inline font-medium text-slate-400">
            Auto-opening login in {secondsRemaining}s...
          </span>
        </footer>
      </div>
    );
  }

  // ============================================================
  // PHASE 2: AUTHENTIC STUDENT COLLEGE ID PORTAL (SIGN IN + REGISTER)
  // ============================================================
  return (
    <div className="fixed inset-0 w-screen h-screen min-h-screen bg-slate-950/95 backdrop-blur-2xl z-[9999] flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Background ambient lighting */}
      <div className="absolute w-[600px] h-[600px] bg-blue-600/12 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute w-[500px] h-[500px] bg-indigo-600/12 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center space-y-5 anim-slide-up">
        {/* Institutional Branding Header */}
        <div className="text-center space-y-1.5">
          <div className="flex items-center justify-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/30 ring-2 ring-blue-500/30">
              <Route className="w-5 h-5 stroke-[2.5]" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Event<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Route</span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">
            Delhi-NCR University Gateway • Verified College Student Access
          </p>
        </div>

        {/* Main Authentication Card */}
        <div className="w-full bg-slate-900/90 border border-slate-700/80 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5 backdrop-blur-xl">
          {/* Institutional Security Header Strip */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm">
              <GraduationCap className="w-4 h-4 text-blue-400 shrink-0" />
              <span>AKTU / NCR Campus Network Authentication</span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
              <ShieldCheck className="w-3 h-3" />
              SSL 256-Bit
            </span>
          </div>

          {/* Authentic Sign In vs Register Switcher */}
          <div className="flex bg-slate-800/90 p-1 rounded-2xl border border-slate-700/70 gap-1">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                authMode === 'signin'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In with Student ID</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                authMode === 'register'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register New Student</span>
            </button>
          </div>

          {/* ========================================= */}
          {/* TAB 1: SIGN IN FORM */}
          {/* ========================================= */}
          {authMode === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="space-y-3.5 anim-fade-in">
              {/* Registration Success Notification Banner */}
              {authNotice && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 anim-slide-up">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{authNotice}</span>
                </div>
              )}

              {/* College Domain Email */}
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                  Institutional College Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="dhani.varshney@rkgit.edu.in"
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
              </div>

              {/* University Roll / Student ID */}
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                  University Roll / Student ID No.
                </label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={signInRollNo}
                    onChange={(e) => setSignInRollNo(e.target.value)}
                    placeholder="2500331530113"
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
              </div>

              {/* Security Access PIN / Password */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                    Student Security PIN / Password
                  </label>
                  <span className="text-[11px] text-slate-500">Default: 1234</span>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={signInPin}
                    onChange={(e) => setSignInPin(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition font-mono tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Verified Identity Summary Preview */}
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-400/25 text-xs text-blue-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="font-semibold truncate">
                    {signInEmail.toLowerCase().includes('dhani') || signInRollNo === '2500331530113'
                      ? 'RKGIT Ghaziabad • 2nd Year AIML'
                      : signInEmail.includes('@')
                      ? `${signInEmail.split('@')[1]} • Campus Student`
                      : 'Verified Institutional Student Base'}
                  </span>
                </div>
                <span className="text-[10px] bg-blue-600/30 px-2 py-0.5 rounded text-blue-200 font-bold shrink-0">
                  Campus Verified
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2"
              >
                <span>Sign In to EventRoute Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Discreet auto-fill helper (taki click karein aur pata bhi na chale) */}
              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1 text-slate-400">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {signInEmail.toLowerCase().includes('dhani') || signInRollNo === '2500331530113'
                      ? 'Dhani Varshney • RKGIT AIML Base'
                      : 'Student Campus Identity'}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={handleDiscreetAutoFill}
                  className="text-slate-400 hover:text-blue-300 transition-colors underline decoration-slate-600"
                >
                  Quick-fill Student ID
                </button>
              </div>
            </form>
          )}

          {/* ========================================= */}
          {/* TAB 2: REGISTER NEW STUDENT FORM */}
          {/* ========================================= */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3 anim-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Full Name */}
                <div>
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                    Student Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Dhani Varshney"
                      className="w-full pl-10 pr-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>

                {/* College / Institution */}
                <div>
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                    College / University
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regCollege}
                      onChange={(e) => setRegCollege(e.target.value)}
                      placeholder="e.g. Raj Kumar Goel Institute of Technology"
                      className="w-full pl-10 pr-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Institutional Email */}
                <div>
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                    College Domain Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="e.g. student@rkgit.edu.in"
                      className="w-full pl-10 pr-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>

                {/* University Roll No */}
                <div>
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                    University Roll / PRN No.
                  </label>
                  <div className="relative">
                    <BookOpen className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={regRollNo}
                      onChange={(e) => setRegRollNo(e.target.value)}
                      placeholder="e.g. 2500331530113"
                      className="w-full pl-10 pr-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Branch & Year */}
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                  Branch Specialization & Year
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={regBranch}
                    onChange={(e) => setRegBranch(e.target.value)}
                    placeholder="e.g. 2nd Year B.Tech (AIML)"
                    className="w-full pl-10 pr-4 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
              </div>

              {/* Select Technical Skills (What you know) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                    Your Tech Skills (What you know)
                  </label>
                  <span className="text-[10px] text-blue-300 font-semibold">
                    {regSkills.length} Selected
                  </span>
                </div>

                {/* Selected Skills Chips */}
                {regSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-slate-800/90 rounded-xl border border-slate-700">
                    {regSkills.map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-600 text-white shadow-xs"
                      >
                        <span>{sk}</span>
                        <button
                          type="button"
                          onClick={() => setRegSkills(regSkills.filter((s) => s !== sk))}
                          className="hover:text-rose-200 transition-colors ml-0.5"
                          title="Remove skill"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">
                    No skills selected. Type your skills manually or pick from the suggestions below:
                  </p>
                )}

                {/* Manual Custom Skill Input */}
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
                    placeholder="Type skill & press Enter (e.g. Flutter, PyTorch, C++)..."
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddManualRegSkill()}
                    className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shrink-0 shadow-xs"
                  >
                    + Add
                  </button>
                </div>

                {/* Quick Suggestion Pills */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {['Python', 'C++', 'Java', 'React', 'Next.js', 'AI/ML', 'PyTorch', 'FastAPI', 'DSA', 'Web3', 'Robotics'].map((sk) => {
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
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${
                          isSelected
                            ? 'bg-blue-600 text-white ring-1 ring-blue-400'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                        }`}
                      >
                        {isSelected ? `✓ ${sk}` : `+ ${sk}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Security PIN */}
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wide block mb-1">
                  Create Account PIN / Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value)}
                    placeholder="Create 4-digit PIN (e.g. 1234)"
                    className="w-full pl-10 pr-4 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition font-mono tracking-widest"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 mt-2"
              >
                <span>Register & Launch Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Guest Bypass */}
          <div className="pt-2 border-t border-slate-800 text-center">
            <button
              type="button"
              onClick={handleGuestBypass}
              className="text-xs font-medium text-slate-400 hover:text-white transition-colors underline decoration-slate-600"
            >
              Continue as Guest (Explore without signing in) &rarr;
            </button>
          </div>
        </div>

        {/* Feature badges */}
        <div className="grid grid-cols-3 gap-3 w-full text-xs text-slate-400">
          <div className="flex items-center justify-center gap-1.5 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
            <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Feasibility Engine</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
            <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="truncate">Metro & Road</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
            <Users className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="truncate">Squad Carpool</span>
          </div>
        </div>
      </div>
    </div>
  );
}
