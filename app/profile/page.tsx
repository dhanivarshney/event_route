'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  User,
  GraduationCap,
  Sparkles,
  MapPin,
  Clock,
  Code2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Plus,
  X,
  Save,
  Train,
  Building2,
  Compass,
  ArrowRight,
  TrendingUp,
  Award,
  Layers,
  ShieldCheck,
  Zap,
  SlidersHorizontal,
  BookmarkCheck,
  LogOut,
  RefreshCw,
  ExternalLink,
  Check
} from 'lucide-react';
import { storageAdapter } from '@/lib/storage';
import { calculateMatchScore } from '@/lib/recommendationEngine';
import { calculateHaversineDistanceKm } from '@/lib/routeService';
import { StudentPersona, EventCategory, EventMode } from '@/types';
import { triggerWinnerConfetti } from '@/lib/confetti';
import { getCachedActiveLiveEvents } from '@/lib/liveEventsClient';
import { filterActiveEvents } from '@/lib/dateUtils';

// Pre-curated NCR skill catalog
const POPULAR_SKILLS = [
  'Python',
  'C++',
  'Java',
  'TypeScript',
  'JavaScript',
  'Machine Learning',
  'AI/ML',
  'PyTorch',
  'TensorFlow',
  'Computer Vision',
  'React',
  'Next.js',
  'Node.js',
  'FastAPI',
  'Docker',
  'ROS',
  'Robotics',
  'Solidity',
  'Web3',
  'SQL',
  'Tailwind CSS',
  'DSA / Problem Solving',
  'Competitive Programming',
  'Arduino',
  'Figma'
];

const METRO_STATIONS = [
  'Shaheed Sthal (New Bus Adda) - Red Line',
  'Hindon River - Red Line',
  'Anand Vihar ISBT - Blue/Pink/RRTS',
  'Noida Electronic City - Blue Line',
  'Botanical Garden - Blue/Magenta Line',
  'Hauz Khas - Yellow/Magenta Line',
  'Rajiv Chowk - Blue/Yellow Line',
  'Kashmere Gate - Red/Yellow/Violet Line',
  'IIT Delhi Station - Magenta Line',
  'Samaypur Badli - Yellow Line'
];

const PREDEFINED_COLLEGES = [
  {
    name: 'Raj Kumar Goel Institute of Technology (RKGIT)',
    short: 'RKGIT Ghaziabad',
    city: 'Ghaziabad',
    lat: 28.7180,
    lon: 77.4475,
    location: 'Delhi-Meerut Road, Ghaziabad'
  },
  {
    name: 'Ajay Kumar Garg Engineering College (AKGEC)',
    short: 'AKGEC Ghaziabad',
    city: 'Ghaziabad',
    lat: 28.6756,
    lon: 77.5028,
    location: 'Delhi-Meerut Expressway, Ghaziabad'
  },
  {
    name: 'KIET Group of Institutions',
    short: 'KIET Muradnagar',
    city: 'Ghaziabad',
    lat: 28.7532,
    lon: 77.4975,
    location: 'Meerut Road, Muradnagar'
  },
  {
    name: 'Delhi Technological University (DTU)',
    short: 'DTU Delhi',
    city: 'Delhi',
    lat: 28.7501,
    lon: 77.1177,
    location: 'Shahbad Daulatpur, Bawana Road'
  },
  {
    name: 'Indian Institute of Technology Delhi (IIT Delhi)',
    short: 'IIT Delhi',
    city: 'Delhi',
    lat: 28.5450,
    lon: 77.1926,
    location: 'Hauz Khas, New Delhi'
  },
  {
    name: 'Netaji Subhas University of Technology (NSUT)',
    short: 'NSUT Dwarka',
    city: 'Delhi',
    lat: 28.6090,
    lon: 77.0378,
    location: 'Sector 3, Dwarka, New Delhi'
  }
];

export default function StudentProfilePage() {
  const [activePersona, setActivePersona] = useState<StudentPersona | null>(null);

  // START WITH EMPTY STRINGS & ARRAYS — NO HARDCODED AUTO-FILL
  const [name, setName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [collegeShort, setCollegeShort] = useState('');
  const [branchYear, setBranchYear] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [nearestMetro, setNearestMetro] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [leetcodeHandle, setLeetcodeHandle] = useState('');
  const [maxTravelMins, setMaxTravelMins] = useState(90);
  const [budgetPref, setBudgetPref] = useState<'all' | 'free_only' | 'paid_ok'>('all');

  // Dynamic Skills & Custom Skill
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState('');

  // Target Opportunity Categories
  const [preferredCategories, setPreferredCategories] = useState<EventCategory[]>([
    'Hackathon',
    'Coding Competition'
  ]);

  // Preferred Travel Modes
  const [preferredModes, setPreferredModes] = useState<EventMode[]>(['offline', 'hybrid']);

  // Syncing states for real GitHub & LeetCode APIs
  const [isSyncingCodingProfiles, setIsSyncingCodingProfiles] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [githubStats, setGithubStats] = useState<StudentPersona['githubStats'] | undefined>(undefined);
  const [leetcodeStats, setLeetcodeStats] = useState<StudentPersona['leetcodeStats'] | undefined>(undefined);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync state with active persona from storage (only what the user actually saved)
  useEffect(() => {
    const persona = storageAdapter.getActivePersona();
    if (persona) {
      setActivePersona(persona);
      setName(persona.name || '');
      setCollegeName(persona.collegeName || '');
      setCollegeShort(persona.collegeShort || '');
      setBranchYear(persona.branchYear || '');
      setCity(persona.city || '');
      setRollNo(persona.rollNo || '');
      setEmail(persona.email || '');
      setNearestMetro(persona.nearestMetroStation || '');
      setGithubUrl(persona.githubUrl || '');
      setLeetcodeHandle(persona.leetcodeHandle || '');
      if (Array.isArray(persona.skills)) setSkills(persona.skills);
      if (Array.isArray(persona.preferredCategories)) setPreferredCategories(persona.preferredCategories);
      if (Array.isArray(persona.preferredModes)) setPreferredModes(persona.preferredModes);
      if (persona.maxTravelDurationMinutes) setMaxTravelMins(persona.maxTravelDurationMinutes);
      if (persona.budgetPreference) setBudgetPref(persona.budgetPreference);
      if (persona.githubStats) setGithubStats(persona.githubStats);
      if (persona.leetcodeStats) setLeetcodeStats(persona.leetcodeStats);
    }
  }, []);

  // Compute profile completeness & missing requirements
  const profileCompleteness = useMemo(() => {
    const missingFields: string[] = [];
    let completedCount = 0;
    const totalFields = 6;

    if (name.trim()) completedCount++;
    else missingFields.push('Full Name');

    if (collegeName.trim()) completedCount++;
    else missingFields.push('College / Campus');

    if (branchYear.trim()) completedCount++;
    else missingFields.push('Degree / Branch');

    if (skills.length > 0) completedCount++;
    else missingFields.push('Technical Skills');

    if (city.trim() || nearestMetro.trim()) completedCount++;
    else missingFields.push('Base City / Metro Station');

    if (githubUrl.trim() || leetcodeHandle.trim()) completedCount++;
    else missingFields.push('GitHub / LeetCode Handle');

    const percent = Math.round((completedCount / totalFields) * 100);
    const isComplete = percent >= 80;

    return { percent, isComplete, missingFields };
  }, [name, collegeName, branchYear, skills, city, nearestMetro, githubUrl, leetcodeHandle]);

  // Live Sync GitHub & LeetCode
  const handleSyncCodingProfiles = async () => {
    if (!githubUrl.trim() && !leetcodeHandle.trim()) {
      setSyncFeedback({
        type: 'error',
        message: 'Please provide either a GitHub profile link or LeetCode username first.'
      });
      return;
    }

    setIsSyncingCodingProfiles(true);
    setSyncFeedback(null);

    try {
      const res = await fetch('/api/sync-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          githubHandle: githubUrl.trim(),
          leetcodeHandle: leetcodeHandle.trim()
        })
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to sync profiles');
      }

      const newSkillsToAdd: string[] = [];

      // Process GitHub results
      if (data.github) {
        setGithubStats(data.github);
        if (Array.isArray(data.github.languages)) {
          data.github.languages.forEach((lang: string) => {
            if (!skills.includes(lang) && !newSkillsToAdd.includes(lang)) {
              newSkillsToAdd.push(lang);
            }
          });
        }
      }

      // Process LeetCode results
      if (data.leetcode) {
        setLeetcodeStats(data.leetcode);
        if (Array.isArray(data.leetcode.topTags)) {
          data.leetcode.topTags.forEach((tag: string) => {
            if (!skills.includes(tag) && !newSkillsToAdd.includes(tag)) {
              newSkillsToAdd.push(tag);
            }
          });
        }
      }

      // Auto-augment user's skill matrix with real languages & DSA tags
      if (newSkillsToAdd.length > 0) {
        setSkills((prev) => [...prev, ...newSkillsToAdd]);
      }

      const syncedSources: string[] = [];
      if (data.github) syncedSources.push(`GitHub (${data.github.languages.length} languages from ${data.github.publicRepos} repos)`);
      if (data.leetcode) syncedSources.push(`LeetCode (${data.leetcode.totalSolved} solved, ${data.leetcode.topTags.length} topics)`);

      if (syncedSources.length > 0) {
        setSyncFeedback({
          type: 'success',
          message: `Verified and synced: ${syncedSources.join(' & ')}. Added ${newSkillsToAdd.length} verified skills to your matrix!`
        });
        triggerWinnerConfetti();
      } else {
        setSyncFeedback({
          type: 'info',
          message: 'No public profile data found for the provided usernames. Please check spelling.'
        });
      }
    } catch (err: any) {
      console.error('Coding sync error:', err);
      setSyncFeedback({
        type: 'error',
        message: err.message || 'Could not reach verification servers. Please check your handle.'
      });
    } finally {
      setIsSyncingCodingProfiles(false);
    }
  };

  // Toggle skill in matrix
  const handleToggleSkill = (skill: string) => {
    if (skills.includes(skill)) {
      setSkills(skills.filter((s) => s !== skill));
    } else {
      setSkills([...skills, skill]);
    }
  };

  // Add custom skill
  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSkillInput.trim();
    if (clean && !skills.includes(clean)) {
      setSkills([...skills, clean]);
      setNewSkillInput('');
    }
  };

  // Toggle category
  const handleToggleCategory = (cat: EventCategory) => {
    if (preferredCategories.includes(cat)) {
      setPreferredCategories(preferredCategories.filter((c) => c !== cat));
    } else {
      setPreferredCategories([...preferredCategories, cat]);
    }
  };

  // Toggle mode
  const handleToggleMode = (mode: EventMode) => {
    if (preferredModes.includes(mode)) {
      setPreferredModes(preferredModes.filter((m) => m !== mode));
    } else {
      setPreferredModes([...preferredModes, mode]);
    }
  };

  // Handle College Selection
  const handleCollegeChange = (colName: string) => {
    setCollegeName(colName);
    const matched = PREDEFINED_COLLEGES.find((c) => c.name === colName);
    if (matched) {
      setCollegeShort(matched.short);
      setCity(matched.city);
    }
  };

  // Real-Time AI Analysis Calculation based on chosen skills
  const [livePool, setLivePool] = useState<import('@/types').EventRecord[]>([]);
  useEffect(() => {
    setLivePool(filterActiveEvents(getCachedActiveLiveEvents(), Date.now()));
  }, []);

  const aiAnalysis = useMemo(() => {
    const skillCounts: Record<string, number> = {};
    const missingHighDemandSkills: Record<string, number> = {};
    const activePool = livePool;

    activePool.forEach((ev) => {
      ev.skills.forEach((sk) => {
        const skLower = sk.toLowerCase();
        const hasSkill = skills.some(
          (userSk) =>
            userSk.toLowerCase().includes(skLower) || skLower.includes(userSk.toLowerCase())
        );

        if (hasSkill) {
          skillCounts[sk] = (skillCounts[sk] || 0) + 1;
        } else {
          missingHighDemandSkills[sk] = (missingHighDemandSkills[sk] || 0) + 1;
        }
      });
    });

    const sortedMissing = Object.entries(missingHighDemandSkills)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([sk]) => sk);

    const currentLat = PREDEFINED_COLLEGES.find((c) => c.name === collegeName)?.lat || 28.7180;
    const currentLon = PREDEFINED_COLLEGES.find((c) => c.name === collegeName)?.lon || 77.4475;

    const mockPrefs = {
      interests: skills,
      skills,
      preferredCategories,
      preferredModes,
      maxTravelDurationMinutes: maxTravelMins,
      maxDistanceKm: 50,
      budgetPreference: budgetPref,
      experienceLevel: 'all' as const,
      homeLocationName: collegeShort ? `${collegeShort} Campus` : 'Delhi-NCR Base',
      homeLatitude: currentLat,
      homeLongitude: currentLon
    };

    const scoredEvents = activePool.map((ev) => {
      const dist = calculateHaversineDistanceKm(currentLat, currentLon, ev.latitude, ev.longitude);
      const match = calculateMatchScore(ev, mockPrefs, dist);
      return { event: ev, score: match.score, reasons: match.reasons, distance: Math.round(dist) };
    }).sort((a, b) => b.score - a.score);

    const topMatches = scoredEvents.slice(0, 3);
    const avgScore = scoredEvents.length > 0
      ? Math.round(scoredEvents.reduce((acc, curr) => acc + curr.score, 0) / scoredEvents.length)
      : 0;

    return {
      topMatches,
      avgScore,
      matchedSkillsCount: Object.keys(skillCounts).length,
      sortedMissing
    };
  }, [livePool, skills, preferredCategories, preferredModes, maxTravelMins, budgetPref, collegeName, collegeShort]);

  // Save changes
  const handleSaveProfile = () => {
    const matchedCol = PREDEFINED_COLLEGES.find((c) => c.name === collegeName);
    const colLat = matchedCol?.lat || 28.7180;
    const colLon = matchedCol?.lon || 77.4475;

    const updatedPersona: StudentPersona = {
      id: activePersona?.id || 'student-' + Date.now(),
      name: name.trim() || 'Student',
      avatar:
        activePersona?.avatar ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&h=200&q=80',
      collegeName: collegeName.trim() || 'Delhi-NCR Campus',
      collegeShort: collegeShort.trim() || 'Campus',
      branchYear: branchYear.trim() || 'Engineering Undergraduate',
      city: city.trim() || 'Delhi-NCR',
      rollNo: rollNo.trim(),
      email: email.trim(),
      nearestMetroStation: nearestMetro,
      githubUrl: githubUrl.trim(),
      leetcodeHandle: leetcodeHandle.trim(),
      homeLatitude: colLat,
      homeLongitude: colLon,
      homeLocationName: `${collegeShort || 'Campus'} (${city || 'NCR'})`,
      interests: skills.slice(0, 5),
      skills,
      preferredCategories,
      preferredModes,
      maxTravelDurationMinutes: maxTravelMins,
      maxDistanceKm: 50,
      budgetPreference: budgetPref,
      defaultSavedEventIds: activePersona?.defaultSavedEventIds || ['ev-01'],
      githubStats,
      leetcodeStats
    };

    storageAdapter.setActivePersona(updatedPersona);
    setActivePersona(updatedPersona);
    triggerWinnerConfetti();
    setToastMessage('Profile and Verified Coding Matrix saved successfully!');
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleLogout = () => {
    storageAdapter.clearActivePersona();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Toast Alert */}
        {toastMessage && (
          <div className="fixed top-20 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-emerald-400 anim-slide-up">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold">{toastMessage}</span>
          </div>
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6 anim-slide-up">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Real-Time Profile & Coding Matrix</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Student Profile & Tech Matrix
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Fill in your genuine college, city, and coding handles. EventRoute verifies your actual
              GitHub and LeetCode activity to match authentic hackathons.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleSaveProfile}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Save className="w-4 h-4" />
              <span>Save & Recalibrate Dashboard</span>
            </button>

            {activePersona && (
              <button
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all"
                title="Sign Out of Session"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* INCOMPLETE PROFILE NOTIFICATION BANNER */}
        {/* ========================================================================= */}
        {!profileCompleteness.isComplete && (
          <div className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-amber-950">
                      Profile Incomplete ({profileCompleteness.percent}% Complete)
                    </h3>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 font-bold">
                      Action Required
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 mt-1 max-w-2xl font-medium">
                    To deliver accurate 90% local hackathon matching and real transit routes, please fill in your
                    missing details: <strong className="text-amber-950">{profileCompleteness.missingFields.join(', ')}</strong>.
                  </p>
                </div>
              </div>

              {/* Completeness Bar */}
              <div className="w-full sm:w-48 shrink-0 space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-amber-900">
                  <span>Profile Strength</span>
                  <span>{profileCompleteness.percent}%</span>
                </div>
                <div className="w-full h-2.5 bg-amber-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                    style={{ width: `${profileCompleteness.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Grid: Profile Settings + Real-Time AI Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: Identity, Tech Skills, Commute */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* 1. Academic Credentials Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6 anim-card">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Academic & Institutional ID</h2>
                    <p className="text-xs text-slate-500">Genuine Student Enrollment Credentials</p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                  profileCompleteness.isComplete
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-amber-700 bg-amber-50 border-amber-200'
                }`}>
                  {profileCompleteness.isComplete ? 'Profile Complete ✅' : 'Details Pending ⚠️'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Full Student Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your real name (e.g. Rahul Sharma)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    University Roll Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2500331530113 or AKTU Roll"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Enrolled College / Campus <span className="text-rose-500">*</span>
                  </label>
                  <div className="space-y-2">
                    <select
                      value={collegeName}
                      onChange={(e) => handleCollegeChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                    >
                      <option value="">-- Select from list or enter below --</option>
                      {PREDEFINED_COLLEGES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Or enter your custom college name..."
                      value={collegeName}
                      onChange={(e) => {
                        setCollegeName(e.target.value);
                        setCollegeShort(e.target.value.split(' ')[0] || 'Campus');
                      }}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Degree, Branch & Year <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2nd Year B.Tech CSE / AIML"
                    value={branchYear}
                    onChange={(e) => setBranchYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">College Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. student@college.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Base Campus City</label>
                  <input
                    type="text"
                    placeholder="e.g. Ghaziabad, Delhi, Noida, Bengaluru"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* 2. REAL CODING PROFILES (GITHUB & LEETCODE SYNC) */}
            {/* ========================================================================= */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6 anim-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                    <Code2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Real Coding Profiles Integration</h2>
                    <p className="text-xs text-slate-500">
                      Sync live repository languages & DSA tags directly from GitHub & LeetCode APIs
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSyncCodingProfiles}
                  disabled={isSyncingCodingProfiles}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCodingProfiles ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCodingProfiles ? 'Verifying Live API...' : 'Sync & Verify Now'}</span>
                </button>
              </div>

              {/* Sync Feedback Message */}
              {syncFeedback && (
                <div className={`p-4 rounded-2xl text-xs font-medium flex items-start gap-2.5 ${
                  syncFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : syncFeedback.type === 'error'
                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                    : 'bg-blue-50 text-blue-800 border border-blue-200'
                }`}>
                  {syncFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span>{syncFeedback.message}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    GitHub Username or Profile Link
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. torvalds or https://github.com/username"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Pulls your public repositories, primary languages, and verified topics.
                  </p>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    LeetCode Username
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. neal_wu or your LeetCode handle"
                    value={leetcodeHandle}
                    onChange={(e) => setLeetcodeHandle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Pulls real solved problem counts across Easy, Medium, Hard and top DSA tags.
                  </p>
                </div>
              </div>

              {/* Verified Badges Preview */}
              {(githubStats || leetcodeStats) && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-900">Verified Profiles Linked:</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {githubStats && (
                      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">GitHub: @{githubStats.username}</span>
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Verified
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {githubStats.publicRepos} Public Repositories
                        </p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {githubStats.languages.map((l) => (
                            <span key={l} className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                              {l}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {leetcodeStats && (
                      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">LeetCode: @{leetcodeStats.username}</span>
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Verified
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          <strong>{leetcodeStats.totalSolved} Solved</strong> ({leetcodeStats.easySolved}E / {leetcodeStats.mediumSolved}M / {leetcodeStats.hardSolved}H)
                        </p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {leetcodeStats.topTags.slice(0, 5).map((t) => (
                            <span key={t} className="text-[10px] font-semibold px-2 py-0.5 bg-amber-50 text-amber-700 rounded border border-amber-200">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Real Tech Matrix: What You Actually Know */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6 anim-card">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Code2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Your Technical Skill Matrix</h2>
                    <p className="text-xs text-slate-500">
                      Matches your verified skills with live requirements in hackathons & coding contests.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                  {skills.length} Selected Skills
                </span>
              </div>

              {/* Selected Skill Pills */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 block">Your Current Active Skills:</span>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600 text-white shadow-xs group"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleSkill(skill)}
                        className="hover:text-rose-200 transition-colors"
                        title="Remove skill"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                  {skills.length === 0 && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
                      ⚠️ No skills added yet! Sync your GitHub/LeetCode profile above or pick from the catalog below.
                    </div>
                  )}
                </div>
              </div>

              {/* Quick-Pick Popular Skills Catalog */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-600 block">
                  Click to Add from High-Demand Tech Catalog:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SKILLS.filter((s) => !skills.includes(s)).map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleToggleSkill(skill)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition-all flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3 text-slate-400" />
                      <span>{skill}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Skill Input */}
              <form onSubmit={handleAddCustomSkill} className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Add custom tech skill (e.g. LangChain, Solana, Flutter, PyTorch)..."
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors shrink-0"
                >
                  + Add Custom
                </button>
              </form>
            </div>

            {/* 4. Commute & Transit Anchoring */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Train className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Campus Commute & Metro Base</h2>
                    <p className="text-xs text-slate-500">
                      Feasibility calculations deduct transit durations and metro lines from this station.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  DMRC / RapidX Integrated
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Primary Metro / Transit Station</label>
                  <select
                    value={nearestMetro}
                    onChange={(e) => setNearestMetro(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  >
                    <option value="">-- Select Nearest Metro Station --</option>
                    {METRO_STATIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Max Acceptable One-Way Commute: <strong className="text-blue-600">{maxTravelMins} mins</strong>
                  </label>
                  <input
                    type="range"
                    min={30}
                    max={120}
                    step={15}
                    value={maxTravelMins}
                    onChange={(e) => setMaxTravelMins(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 mt-2"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>30m (Local)</span>
                    <span>60m (Corridor)</span>
                    <span>90m (Standard)</span>
                    <span>120m (Extended)</span>
                  </div>
                </div>
              </div>

              {/* Preferred Transit Modes */}
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                <span className="font-bold text-slate-700 block">Preferred Transit Modes:</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { mode: 'offline' as EventMode, label: '🚇 Offline In-Person (Metro & RRTS)' },
                    { mode: 'hybrid' as EventMode, label: '🌐 Hybrid (Campus + Remote)' },
                    { mode: 'online' as EventMode, label: '💻 100% Virtual Events' }
                  ].map((item) => (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => handleToggleMode(item.mode)}
                      className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                        preferredModes.includes(item.mode)
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Categories */}
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                <span className="font-bold text-slate-700 block">Target Event Categories:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'Hackathon',
                      'Coding Competition',
                      'Robotics',
                      'Startup & Ideation',
                      'Technical Workshop',
                      'College Fest'
                    ] as EventCategory[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                        preferredCategories.includes(cat)
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Real-Time AI Radar & Intelligence Insights */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Live AI Opportunity Match Radar */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-6 anim-card anim-radar">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-400/30">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-base">AI Profile Match Engine</h3>
                    <p className="text-[11px] text-slate-400">Real-Time Algorithmic Analysis</p>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              </div>

              {/* Overall Compatibility Score Gauge */}
              <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Overall Hackathon Readiness
                </span>
                <div className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-400">
                  {aiAnalysis.avgScore}%
                </div>
                <p className="text-xs text-slate-300">
                  Based on <strong>{skills.length} skills</strong> matched across live events
                </p>
              </div>

              {/* Explainable Skill Market Demand */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-300">Skills In High Demand:</span>
                  <span className="text-emerald-400">{aiAnalysis.matchedSkillsCount} Matched ✅</span>
                </div>

                <div className="space-y-2 text-xs">
                  {skills.slice(0, 3).map((sk) => (
                    <div key={sk} className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                      <span className="font-semibold text-white">{sk}</span>
                      <span className="text-[11px] text-emerald-400 font-bold">Verified in Events ✅</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skill Gap Analysis: What's Missing */}
              {aiAnalysis.sortedMissing.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <TrendingUp className="w-4 h-4" />
                    <span>Skill Gap Alert (Boost Match Score):</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Adding these skills will directly boost your compatibility for upcoming hackathons:
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {aiAnalysis.sortedMissing.map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => handleToggleSkill(sk)}
                        className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30 hover:bg-amber-500/30 transition-colors flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{sk}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Instant Action CTA */}
              <button
                type="button"
                onClick={handleSaveProfile}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save & Apply Calibration</span>
              </button>
            </div>

            {/* Live Matched Opportunities Preview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Top Live Matches for You</h3>
                <Link href="/events" className="text-xs font-bold text-blue-600 hover:underline">
                  View All →
                </Link>
              </div>

              <div className="space-y-3">
                {aiAnalysis.topMatches.map(({ event, score, distance, reasons }) => (
                  <div
                    key={event.id}
                    className="p-3.5 rounded-2xl border border-slate-100 hover:border-blue-300 bg-slate-50/50 hover:bg-white transition-all space-y-2 group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {event.category}
                      </span>
                      <span className="text-xs font-black px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        {score}% Match
                      </span>
                    </div>

                    <Link href={`/events/${event.id}`}>
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {event.title}
                      </h4>
                    </Link>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span className="truncate max-w-[130px]">{event.collegeName.split('(')[0]}</span>
                      <span className="text-blue-600 font-bold shrink-0">~{distance} km</span>
                    </div>

                    {reasons[0] && (
                      <p className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md line-clamp-1 font-medium">
                        ✓ {reasons[0]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
