'use client';

import React, { useState } from 'react';
import { ClipboardList, Wifi, Clock } from 'lucide-react';
import LiveKanbanBoard from '@/components/admin/LiveKanbanBoard';
import CompletedOrdersTable from '@/components/admin/CompletedOrdersTable';

export default function OrderHubPage() {
  const [activeTab, setActiveTab] = useState<'live' | 'history'>('live');

  return (
    <div className="space-y-3 pb-6 font-sans">
      {/* Compact Page Header & Tab Selector */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 dark:border-neutral-900 pb-2">
        <div className="space-y-0.5">
          <h2 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">
            Order Hub
          </h2>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500">
            Monitor live kitchen tickets, manage preparation queues, and review checkout histories.
          </p>
        </div>

        {/* Segmented Tab Selector */}
        <div className="flex items-center gap-1 bg-gray-100/70 dark:bg-neutral-900/60 p-1 rounded-xl w-fit border border-gray-200/50 dark:border-neutral-800/50 select-none">
        <button
          onClick={() => setActiveTab('live')}
          className={`h-8 px-3 rounded-lg text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all duration-150
            ${activeTab === 'live'
              ? 'bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm border border-gray-200/60 dark:border-neutral-700/60'
              : 'text-gray-500 hover:text-gray-700 dark:text-neutral-500 dark:hover:text-neutral-300'
            }
          `}
        >
          <Wifi className={`w-3 h-3 ${activeTab === 'live' ? 'text-primary' : 'text-gray-400 dark:text-neutral-600'}`} />
          <span>Live KOT</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`h-8 px-3 rounded-lg text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all duration-150
            ${activeTab === 'history'
              ? 'bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm border border-gray-200/60 dark:border-neutral-700/60'
              : 'text-gray-500 hover:text-gray-700 dark:text-neutral-500 dark:hover:text-neutral-300'
            }
          `}
        >
          <Clock className={`w-3 h-3 ${activeTab === 'history' ? 'text-gray-600 dark:text-neutral-400' : 'text-gray-400 dark:text-neutral-600'}`} />
          <span>Order History</span>
        </button>
      </div>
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
