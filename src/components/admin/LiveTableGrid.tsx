import React from 'react';

interface TableStatus {
  id: string;
  number: string;
  status: 'occupied' | 'available';
  bill: string;
  guestsCount?: number;
  timeElapsed?: string;
}

export default function LiveTableGrid() {
  const tables: TableStatus[] = [
    { id: '1', number: 'Table 01', status: 'occupied', bill: 'Rs. 14,800', guestsCount: 4, timeElapsed: '45 mins ago' },
    { id: '2', number: 'Table 02', status: 'available', bill: 'Rs. 0' },
    { id: '3', number: 'Table 03', status: 'occupied', bill: 'Rs. 6,400', guestsCount: 2, timeElapsed: '12 mins ago' },
    { id: '4', number: 'Table 04', status: 'available', bill: 'Rs. 0' },
    { id: '5', number: 'Table 05', status: 'available', bill: 'Rs. 0' },
    { id: '6', number: 'Table 06', status: 'available', bill: 'Rs. 0' },
  ];

  return (
    <div className="space-y-4">
      {/* Header section with count */}
      <div className="flex items-center justify-between">
        <h3 className="font-syne font-extrabold text-lg text-gray-900 dark:text-white tracking-tight">
          Live Table Status
        </h3>
        <span className="px-2.5 py-1 rounded-lg bg-gray-100 border border-gray-200 text-[10px] font-sans font-bold text-gray-500 dark:bg-neutral-900 dark:border-gray-800 dark:text-neutral-400 select-none">
          2 Occupied
        </span>
      </div>

      {/* Grid Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {tables.map((table) => {
          const isOccupied = table.status === 'occupied';

          return (
            <div
              key={table.id}
              className={`rounded-2xl p-5 border shadow-sm transition-all duration-300 flex flex-col justify-between h-44 select-none relative overflow-hidden group
                ${isOccupied
                  ? 'bg-white border-primary/30 dark:bg-[#0a0a0a] dark:border-primary/40 shadow-[0_4px_25px_rgba(255,85,0,0.08)] scale-[1.01]'
                  : 'bg-white/60 border-gray-200 dark:bg-[#0a0a0a]/30 dark:border-gray-800/80 hover:border-gray-300 dark:hover:border-neutral-700'
                }
              `}
            >
              {/* Optional Subtle glow overlay on hover for occupied */}
              {isOccupied && (
                <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-primary/5 blur-xl pointer-events-none group-hover:bg-primary/10 transition-colors" />
              )}

              {/* Card Top Row */}
              <div className="flex items-start justify-between">
                <div className="space-y-0.5">
                  <span className={`text-[10px] font-bold uppercase tracking-widest font-sans
                    ${isOccupied ? 'text-primary' : 'text-gray-400 dark:text-neutral-500'}
                  `}>
                    DineAI System
                  </span>
                  <h4 className={`text-lg font-syne font-extrabold leading-tight
                    ${isOccupied ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-neutral-500'}
                  `}>
                    {table.number}
                  </h4>
                </div>

                {/* Status Badge */}
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-sans font-black uppercase tracking-wider flex items-center gap-1.5 border
                  ${isOccupied
                    ? 'bg-primary/10 text-primary border-primary/20 animate-pulse'
                    : 'bg-gray-100 text-gray-400 border-gray-200 dark:bg-neutral-800/20 dark:text-neutral-500 dark:border-gray-800'
                  }
                `}>
                  <span className={`w-1.5 h-1.5 rounded-full
                    ${isOccupied ? 'bg-primary' : 'bg-gray-400 dark:bg-neutral-600'}
                  `} />
                  {table.status}
                </span>
              </div>

              {/* Card Center Info (Only for Occupied) */}
              {isOccupied && (
                <div className="text-[10px] font-sans font-semibold text-gray-400 dark:text-neutral-400 space-y-0.5 mt-2">
                  <div className="flex items-center justify-between">
                    <span>Active Guests:</span>
                    <span className="text-gray-900 dark:text-white font-bold">{table.guestsCount} Pax</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Session:</span>
                    <span className="text-gray-900 dark:text-white font-bold">{table.timeElapsed}</span>
                  </div>
                </div>
              )}

              {/* Card Bottom Row */}
              <div className={`flex items-end justify-between border-t pt-3 mt-auto
                ${isOccupied ? 'border-primary/10' : 'border-gray-100 dark:border-gray-900'}
              `}>
                <span className="text-[10px] font-sans font-bold text-gray-400 dark:text-neutral-500">
                  Current Billing
                </span>
                <span className={`text-base font-black font-sans leading-none
                  ${isOccupied ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-neutral-500'}
                `}>
                  {table.bill}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
