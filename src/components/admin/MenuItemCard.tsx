'use client';

import React from 'react';
import { Pencil, Trash2, Image as ImageIcon } from 'lucide-react';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'Starters' | 'Mains' | 'Beverages' | 'Desserts';
  available: boolean;
  popular?: boolean;
  image?: string;
  time?: string;
}

interface MenuItemCardProps {
  item: MenuItem;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string) => void;
  onToggleAvailability: (id: string) => void;
}

export default function MenuItemCard({
  item,
  onEdit,
  onDelete,
  onToggleAvailability,
}: MenuItemCardProps) {
  // Format price to LKR (e.g., Rs. 1,250.00)
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  // Get color for category badges
  const getCategoryBadgeStyle = (category: string) => {
    switch (category) {
      case 'Starters':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'Mains':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'Beverages':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'Desserts':
        return 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  return (
    <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col group">
      
      {/* Top Image Area */}
      <div className="h-28 w-full bg-gray-100 dark:bg-neutral-900/50 border-b border-gray-100 dark:border-gray-800/80 relative flex items-center justify-center overflow-hidden">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-gray-400 dark:text-neutral-600 select-none">
            <ImageIcon className="w-8 h-8 stroke-[1.5]" />
            <span className="text-[10px] font-bold uppercase tracking-wider">No Image</span>
          </div>
        )}

        {/* Category Badge on top of image */}
        <div className="absolute top-3 left-3">
          <span className="px-2.5 py-1 rounded-full text-[10px] font-sans font-semibold uppercase tracking-wider shadow-sm bg-black/60 backdrop-blur-md text-white border border-white/10">
            {item.category}
          </span>
        </div>

        {/* Availability Badge on top of image if unavailable */}
        {!item.available && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-red-600 text-white font-syne font-black text-xs uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Body Info */}
      <div className="p-3 flex-1 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-syne font-black text-sm text-gray-900 dark:text-white leading-snug group-hover:text-primary transition-colors">
            {item.name}
          </h4>
          <span className="font-syne font-black text-xs text-primary whitespace-nowrap shrink-0">
            {formatPrice(item.price)}
          </span>
        </div>

        <p className="text-[10px] text-gray-500 dark:text-neutral-400 font-sans leading-relaxed line-clamp-2">
          {item.description || 'No description provided for this menu item.'}
        </p>
      </div>

      {/* Footer Actions */}
      <div className="px-4 pb-4 pt-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#0a0a0a]/50 flex items-center justify-between gap-2">
        {/* Available Toggle Switch */}
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <div className="relative">
            <input
              type="checkbox"
              checked={item.available}
              onChange={() => onToggleAvailability(item.id)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-gray-250 peer-focus:outline-none dark:bg-neutral-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-emerald-500" />
          </div>
          <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-gray-500 dark:text-neutral-400">
            {item.available ? 'Available' : 'Unavailable'}
          </span>
        </label>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onEdit(item)}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 border border-gray-200/50 dark:border-gray-800/80 flex items-center justify-center text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white cursor-pointer transition-colors"
            title="Edit Item"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          
          <button
            onClick={() => onDelete(item.id)}
            className="w-8 h-8 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 border border-gray-200/50 dark:border-gray-800/80 hover:border-red-200 dark:hover:border-red-900/30 flex items-center justify-center text-gray-600 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer transition-colors"
            title="Delete Item"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

    </div>
  );
}
