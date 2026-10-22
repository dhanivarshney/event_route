'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import HeroEntryOverlay from '@/components/HeroEntryOverlay';

export default function RootGatewayPage() {
  const router = useRouter();

  const handleDismissOverlay = () => {
    router.replace('/events');
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <HeroEntryOverlay onEnter={handleDismissOverlay} />
    </div>
  );
}
