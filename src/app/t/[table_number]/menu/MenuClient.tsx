'use client';

import React, { useState, useMemo } from 'react';
import AddToCartButton from '@/components/AddToCartButton';
import { DUMMY_MENU } from './menuData';

const CATEGORIES = ['Popular', 'Mains', 'Starters', 'Beverages', 'Desserts'];

interface MenuClientProps {
  tableNumber: string;
  sessionId: string;
}

export default function MenuClient({ tableNumber, sessionId }: MenuClientProps) {
  const [selectedCategory, setSelectedCategory] = useState('Popular');

  // Filter items by category
  const filteredItems = useMemo(() => {
    return DUMMY_MENU.filter((item) => {
      if (selectedCategory === 'Popular') {
        return item.popular;
      }
      return item.category === selectedCategory;
    });
  }, [selectedCategory]);

  return (
    <div className="min-h-screen bg-background text-text flex flex-col antialiased">
      {/* 1. Sticky Top Header */}
      <header className="sticky top-0 z-40 w-full bg-background/90 backdrop-blur-md border-b border-text/10 px-4 py-3 md:py-4 transition-all">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-sm font-black text-text tracking-wide">
              DineAI Gourmet
            </span>
            <span className="text-xs text-text/60 font-medium mt-0.5">
              Table: {tableNumber}
            </span>
          </div>
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
        </div>
      </header>

      {/* 2. Horizontally Scrollable Category Pill Bar */}
      <nav className="sticky top-[53px] md:top-[68px] z-30 w-full bg-background/90 backdrop-blur-md border-b border-text/5 py-3 scrollbar-none overflow-x-auto">
        <div className="max-w-md mx-auto px-4 flex gap-2">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/15'
                    : 'bg-background text-text/70 border border-text/10 hover:bg-accent/10'
                }`}
              >
                {cat === 'Popular' ? '🔥 Popular' : cat}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 3. Vertical Menu List */}
      <main className="flex-grow max-w-md mx-auto w-full px-4 pt-4 pb-28">
        <div className="space-y-3.5">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => {
              return (
                <div
                  key={item.id}
                  className="flex bg-background rounded-2xl p-3 gap-4 border border-text/10 shadow-sm relative overflow-hidden transition-all duration-300 hover:shadow hover:border-primary/20 animate-fade-in"
                >
                  {/* Left Column: Image */}
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-accent/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {item.popular && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-primary/95 text-[8px] font-black text-primary-foreground uppercase rounded-md tracking-wider">
                        ★ Pop
                      </span>
                    )}
                  </div>

                  {/* Right Column: Details */}
                  <div className="flex flex-col justify-between flex-grow">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-text text-sm leading-snug line-clamp-1">
                          {item.name}
                        </h3>
                        <span className="font-black text-text/70 text-sm shrink-0">
                          ${item.price.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-text/60 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {/* Integrated AddToCartButton */}
                    <div className="flex items-center justify-end mt-2">
                      <AddToCartButton sessionId={sessionId} itemId={item.id} />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 bg-background rounded-2xl border border-text/10 p-6">
              <span className="text-2xl">🍽️</span>
              <h3 className="font-bold text-text mt-2">No items available</h3>
              <p className="text-xs text-text/60 mt-1">
                There are no items currently in this category.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
