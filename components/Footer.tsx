'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Heart, Shield, Navigation } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <Calendar className="w-5 h-5 stroke-[2.5]" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                Event<span className="text-blue-400">Route</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              AI-Powered Inter-College Event Discovery & Smart Travel Planning Platform.
              Connecting students across Delhi-NCR with technical fests, hackathons, robotics
              competitions, and conferences—coupled with deterministic journey feasibility.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 p-3 rounded-lg border border-slate-700/60 max-w-lg">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Transit Disclaimer:</strong> Route durations and departure recommendations are deterministic estimates based on standard road conditions and safety buffers. Arrival is not guaranteed.
              </span>
            </div>
          </div>

          {/* Quick Navigation */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/events" className="hover:text-blue-400 transition-all duration-200 hover:translate-x-1 inline-block">
                  All Opportunities
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-blue-400 transition-all duration-200 hover:translate-x-1 inline-block">
                  Interactive Map
                </Link>
              </li>
              <li>
                <Link href="/planner" className="hover:text-blue-400 transition-all duration-200 hover:translate-x-1 inline-block">
                  Journey Planner
                </Link>
              </li>
              <li>
                <Link href="/feasibility" className="hover:text-blue-400 transition-colors">
                  “Can I Make It?” Engine
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-blue-400 transition-all duration-200 hover:translate-x-1 inline-block">
                  Event Comparison
                </Link>
              </li>
            </ul>
          </div>

          {/* Student Hubs */}
          <div>
            <h4 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">
              Regional Hubs
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>AKGEC & KIET Ghaziabad</li>
              <li>ABES & IMS Ghaziabad</li>
              <li>IIT Delhi & DTU Bawana</li>
              <li>IIIT Delhi & NSUT Dwarka</li>
              <li>Amity & JSS Noida</li>
              <li>Galgotias & Bennett Gr. Noida</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© 2026 EventRoute. Built for Hackathons & Student Builders.</p>
          <div className="flex items-center gap-1">
            <span>Powered by OpenStreetMap, OSRM &</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" />
            <span>Next.js App Router</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
