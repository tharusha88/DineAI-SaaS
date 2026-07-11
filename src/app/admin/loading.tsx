import React from 'react';

export default function AdminLoading() {
  return (
    <div className="w-full h-full p-2 flex flex-col gap-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-gray-100 dark:border-neutral-900 pb-5">
        <div className="space-y-2">
          <div className="h-7 bg-gray-200 dark:bg-neutral-800 rounded-lg w-48" />
          <div className="h-3 bg-gray-100 dark:bg-neutral-900 rounded-lg w-72" />
        </div>
        <div className="h-9 bg-gray-100 dark:bg-neutral-900 rounded-xl w-36" />
      </div>

      {/* Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-white dark:bg-[#080808] border border-gray-100 dark:border-neutral-900 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="h-4 bg-gray-100 dark:bg-neutral-900 rounded-md w-20" />
              <div className="h-8 w-8 bg-gray-50 dark:bg-neutral-950 rounded-lg" />
            </div>
            <div className="space-y-2">
              <div className="h-8 bg-gray-200 dark:bg-neutral-800 rounded-lg w-16" />
              <div className="h-3 bg-gray-50 dark:bg-neutral-950 rounded-md w-24" />
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Area Skeleton */}
      <div className="h-96 bg-white dark:bg-[#080808] border border-gray-100 dark:border-neutral-900 rounded-2xl p-5">
        <div className="h-5 bg-gray-200 dark:bg-neutral-800 rounded-lg w-32 mb-6" />
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-50 dark:bg-neutral-950 rounded-xl w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
