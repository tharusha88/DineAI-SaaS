import React from 'react';
import { DollarSign, Utensils, LayoutGrid, Users } from 'lucide-react';

export default function AnalyticsCards() {
  const cards = [
    {
      name: "Today's Revenue",
      value: "Rs. 45,200",
      change: "+12.4% from yesterday",
      isPositive: true,
      icon: DollarSign,
      colorClass: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
    },
    {
      name: "Active Orders",
      value: "18 Orders",
      change: "5 in preparation, 13 waiting",
      isPositive: true,
      icon: Utensils,
      colorClass: "bg-primary/10 text-primary dark:bg-primary/20 dark:text-orange-400",
    },
    {
      name: "Active Tables",
      value: "8 / 12",
      change: "4 vacant, 0 cleaning",
      isPositive: false,
      icon: LayoutGrid,
      colorClass: "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
    },
    {
      name: "Total Customers",
      value: "284 Guests",
      change: "+8.2% weekly increase",
      isPositive: true,
      icon: Users,
      colorClass: "bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {cards.map((card) => {
        const IconComponent = card.icon;

        return (
          <div
            key={card.name}
            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm transition-all duration-200 flex items-center justify-between select-none
              dark:bg-[#0a0a0a] dark:border-gray-800
            "
          >
            <div className="space-y-1.5 min-w-0">
              <span className="text-xs font-semibold text-gray-400 dark:text-neutral-500 uppercase tracking-wider block truncate">
                {card.name}
              </span>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white font-sans leading-none">
                {card.value}
              </h3>
              <p className="text-[10px] text-gray-400 dark:text-neutral-400 leading-none truncate font-sans">
                <span className={card.isPositive ? "text-emerald-500 font-bold" : "text-gray-400 font-normal"}>
                  {card.change.split(' ')[0]}
                </span>{" "}
                {card.change.substring(card.change.indexOf(' ') + 1)}
              </p>
            </div>

            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.colorClass}`}>
              <IconComponent className="w-6 h-6" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
