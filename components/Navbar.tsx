'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Calendar,
  MapPin,
  Clock,
  Layers,
  BookmarkCheck,
  Menu,
  X,
  SlidersHorizontal,
  UserCheck,
  User,
  LogOut
} from 'lucide-react';
import { storageAdapter } from '@/lib/storage';
import { StudentPersona } from '@/types';
import AuthModal from './AuthModal';
import Image from 'next/image';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);
  const [activePersona, setActivePersona] = useState<StudentPersona | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const updateCounters = () => {
      setSavedCount(storageAdapter.getSavedEvents().length);
      setCompareCount(storageAdapter.getCompareIds().length);
      setActivePersona(storageAdapter.getActivePersona());
    };

    updateCounters();
    window.addEventListener('eventroute_saved_events_updated', updateCounters);
    window.addEventListener('eventroute_compare_updated', updateCounters);
    window.addEventListener('eventroute_persona_updated', updateCounters);

    return () => {
      window.removeEventListener('eventroute_saved_events_updated', updateCounters);
      window.removeEventListener('eventroute_compare_updated', updateCounters);
      window.removeEventListener('eventroute_persona_updated', updateCounters);
    };
  }, []);

  const handleLogout = () => {
    storageAdapter.clearActivePersona();
    window.location.href = '/';
  };

  const navLinks = [
    { href: '/events', label: 'Dashboard', icon: Compass },
    { href: '/explore', label: 'Map Explorer', icon: MapPin },
    { href: '/planner', label: 'Journey Planner', icon: Clock },
    { href: '/feasibility', label: 'Can I Make It?', icon: SlidersHorizontal },
    {
      href: '/compare',
      label: 'Compare',
      icon: Layers,
      badge: compareCount > 0 ? compareCount : undefined
    },
    {
      href: '/my-journey',
      label: 'My Journey',
      icon: BookmarkCheck,
      badge: savedCount > 0 ? savedCount : undefined
    }
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <Link href="/events" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300">
              <Calendar className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                Event<span className="text-blue-600">Route</span>
              </span>
              <p className="text-[10px] uppercase font-semibold tracking-wider text-slate-600 -mt-1 hidden sm:block">
                Navigate the Opportunity
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                  {link.badge !== undefined && (
                    <span className="ml-1 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-blue-600 rounded-full animate-pulse">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Natural Student Profile & Auth */}
          <div className="hidden sm:flex items-center gap-2.5">
            {activePersona ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all duration-200 hover:scale-105 active:scale-95 text-left shadow-2xs group"
                  title="View Student Profile & Skills"
                >
                  <div className="relative w-7 h-7 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                    <Image
                      src={activePersona.avatar}
                      alt={activePersona.name}
                      fill
                      unoptimized
                      className="object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 block">
                        {activePersona.name ? activePersona.name.split(' ')[0] : 'Profile'}
                      </span>
                      {(!activePersona.skills || activePersona.skills.length === 0 || !activePersona.collegeName) && (
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" title="Profile incomplete: complete details" />
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium block truncate max-w-[100px]">
                      {activePersona.collegeShort || 'Set Profile'}
                    </span>
                  </div>
                </Link>

                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-xs font-bold text-slate-600 hover:text-rose-600 transition-all duration-200 hover:scale-105 active:scale-95 shadow-2xs"
                  title="Logout / Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all duration-200 hover:scale-105 active:scale-95 shadow-2xs"
              >
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Student Login</span>
              </button>
            )}

            <Link
              href="/feasibility"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Can I Make It?</span>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-1 shadow-lg">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-base font-medium ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                </div>
                {link.badge !== undefined && (
                  <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold text-white bg-blue-600 rounded-full">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
          {activePersona && (
            <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 text-sm font-bold text-slate-800"
              >
                <div className="relative w-7 h-7 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                  <Image
                    src={activePersona.avatar}
                    alt={activePersona.name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <span>{activePersona.name} ({activePersona.collegeShort})</span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          )}
          <div className="pt-3">
            <Link
              href="/feasibility"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700"
            >
              <Clock className="w-4 h-4" />
              Check Feasibility
            </Link>
          </div>
        </div>
      )}

      {/* Instant Persona Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        activePersona={activePersona}
      />
    </header>
  );
}
