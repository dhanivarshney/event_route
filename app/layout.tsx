import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ComparisonDrawer from '@/components/ComparisonDrawer';

export const metadata: Metadata = {
  title: 'EventRoute — Navigate the Opportunity | AI College Event & Travel Discovery',
  description:
    'Discover inter-college hackathons, coding contests, robotics fests, and workshops across Delhi-NCR. Grounded journey feasibility with departure time calculation.',
  keywords: [
    'inter-college events',
    'hackathons',
    'travel planning',
    'student opportunities',
    'Delhi NCR colleges',
    'AKGEC',
    'IIT Delhi',
    'DTU'
  ]
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-600 selection:text-white">
        <Suspense fallback={<div className="h-16 bg-white border-b border-slate-200" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <ComparisonDrawer />
        <Footer />
      </body>
    </html>
  );
}
