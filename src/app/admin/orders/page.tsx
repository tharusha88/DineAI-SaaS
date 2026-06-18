'use client';

import React, { useState } from 'react';
import { ClipboardList, Radio, History } from 'lucide-react';
import LiveKanbanBoard from '@/components/admin/LiveKanbanBoard';
import CompletedOrdersTable from '@/components/admin/CompletedOrdersTable';

export default function OrderHubPage() {
  const [activeTab, setActiveTab] = useState<'live' | 'history'>('live');

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-gray-800 pb-5">
        <div className="space-y-0.5">
          <h2 className="text-2xl font-syne font-extrabold text-gray-900 dark:text-white tracking-tight">
            Order Hub
          </h2>
          <p className="text-xs text-gray-400 dark:text-neutral-500 font-sans">
            Monitor active guest orders, manage kitchen preparation queues, and review checkout histories.
          </p>
        </div>
      </div>

      {/* Tab Selector Navigation UI */}
      <div className="flex bg-gray-100 dark:bg-neutral-900/50 p-1 rounded-2xl w-fit border border-gray-200/20 dark:border-neutral-800/40 select-none">
        <button
          onClick={() => setActiveTab('live')}
          className={`h-11 px-5.5 rounded-xl text-xs font-sans font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'live'
              ? 'bg-primary text-white shadow-md shadow-primary/10'
              : 'text-gray-500 hover:text-gray-700 dark:text-neutral-400 dark:hover:text-white'
          }`}
        >
          <Radio className={`w-4 h-4 ${activeTab === 'live' ? 'animate-pulse' : ''}`} />
          <span>Live KOT</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`h-11 px-5.5 rounded-xl text-xs font-sans font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'history'
              ? 'bg-primary text-white shadow-md shadow-primary/10'
              : 'text-gray-500 hover:text-gray-700 dark:text-neutral-400 dark:hover:text-white'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Order History</span>
        </button>
      </div>

      {/* Main Content Area */}
      {activeTab === 'live' ? (
        <LiveKanbanBoard />
      ) : (
        <CompletedOrdersTable />
      )}

    </div>
  );
}
