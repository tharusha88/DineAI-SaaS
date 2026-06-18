import React from 'react';
import AnalyticsCards from '@/components/admin/AnalyticsCards';
import LiveTableGrid from '@/components/admin/LiveTableGrid';

export default function DashboardPage() {
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-8 pb-12 select-none">
      
      {/* Dashboard Header Title & Date */}
      <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between border-b border-gray-200 dark:border-gray-800 pb-5">
        <div className="space-y-0.5">
          <h2 className="text-2xl font-syne font-extrabold text-gray-900 dark:text-white tracking-tight">
            Dashboard Overview
          </h2>
          <p className="text-xs text-gray-400 dark:text-neutral-500 font-sans">
            Welcome back! Here is what's happening at your restaurant today.
          </p>
        </div>
        
        <span className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-sans font-bold text-gray-600 shadow-sm leading-none dark:bg-[#0a0a0a] dark:border-gray-800 dark:text-neutral-300">
          📅 {currentDate}
        </span>
      </div>

      {/* Analytics Summary Cards (Today's Revenue, Active Orders, etc.) */}
      <section className="space-y-4">
        <AnalyticsCards />
      </section>

      {/* Live Table status map */}
      <section className="space-y-4">
        <LiveTableGrid />
      </section>

    </div>
  );
}
