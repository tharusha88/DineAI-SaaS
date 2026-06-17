'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import AddToCartButton from '@/components/AddToCartButton';
import { MenuItem } from './menuData';

function MenuImage({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);
  if (hasError || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-accent/5 text-primary/30 p-2 text-center">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75H18a3.75 3.75 0 0 0 0-7.5h-.008a3.75 3.75 0 0 0-7.333-1.15A3.75 3.75 0 0 0 4.61 12.02a3.75 3.75 0 0 0-2.36 3.73Z" />
        </svg>
        <span className="text-[7px] font-sans font-black uppercase tracking-widest mt-1 text-text/30 truncate max-w-full">{alt}</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setHasError(true)}
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
    />
  );
}

const CATEGORIES = ['Popular', 'Mains', 'Starters', 'Beverages', 'Desserts'];

interface MenuClientProps {
  tableNumber: string;
  sessionId: string;
  menuItems: MenuItem[];
}

export default function MenuClient({ tableNumber, sessionId, menuItems }: MenuClientProps) {
  const [selectedCategory, setSelectedCategory] = useState('Popular');

  // Dynamically apply obsidian theme to root element on mount
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'obsidian');
    return () => {
      document.documentElement.removeAttribute('data-theme');
    };
  }, []);

  // Filter items by category
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCategory === 'Popular') {
        return item.popular;
      }
      return item.category === selectedCategory;
    });
  }, [selectedCategory, menuItems]);

  return (
    <div className="h-full bg-background text-text flex flex-col antialiased overflow-hidden relative">
      {/* Zen Background Accent Glows (constrained to fixed px sizes) */}
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />

      {/* 1. Header Section */}
      <header className="w-full bg-transparent px-4 pt-10 pb-4 transition-all shrink-0">
        <div className="max-w-md mx-auto space-y-1">
          <span className="text-[10px] font-sans font-black uppercase tracking-widest text-[#FF5500]">
            Table {tableNumber}
          </span>
          <h1 className="text-2xl font-syne font-extrabold text-white tracking-tight leading-none">
            Explore Our Menu
          </h1>
        </div>
      </header>

      {/* 2. Horizontally Scrollable Category Pill Bar */}
      <nav className="w-full bg-transparent py-3 scrollbar-none overflow-x-auto shrink-0">
        <div className="max-w-md mx-auto px-4 flex gap-2">
          {CATEGORIES.map((cat, idx) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2.5 rounded-xl text-[10.5px] font-sans font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-[#1C1D21] text-white shadow-[0_0_15px_rgba(255,255,255,0.22)] border border-white/35 scale-[1.02]'
                    : 'bg-[#121316] text-neutral-400 border border-neutral-800/80 hover:text-white hover:border-neutral-700'
                } animate-slide-in-left`}
                style={{ animationDelay: `${idx * 70}ms` }}
              >
                <span className="flex items-center gap-1.5">
                  {cat === 'Mains' && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={isActive ? '#FFFFFF' : '#ff5900'}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4 shrink-0"
                    >
                      <path d="m16 2-2.3 2.3c-.8.8-1.1 2-1 3.2L13 11l-8 8v3h3l8-8 3.5.3c1.2.1 2.4-.2 3.2-1L22 10z" />
                      <path d="m15 15 3.5 3.5" />
                      <path d="m9 8 .5-.5C10 7 10 6 9.5 5.5l-.2-.3C8.8 4.7 8 4.7 7.5 5.2L6 6.7C5 7.7 5 9.3 6 10.3L9 13" />
                      <path d="M16 8v5M20 8v5" />
                    </svg>
                  )}
                  {cat === 'Beverages' && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={isActive ? '#FFFFFF' : '#ff5900'}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4 shrink-0"
                    >
                      <path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8" />
                      <path d="M5 8h14" />
                      <path d="M18 8a2 2 0 0 0 1-1.73l.44-5.34a.85.85 0 0 0-.84-.93H16" />
                      <path d="M12 11h.01" />
                      <path d="M9 14h.01" />
                      <path d="M12 17h.01" />
                      <path d="M15 14h.01" />
                    </svg>
                  )}
                  {cat === 'Desserts' && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={isActive ? '#FFFFFF' : '#ff5900'}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4 shrink-0"
                    >
                      <circle cx="12" cy="5" r="1" />
                      <path d="M12 6.01v.01" />
                      <path d="M12 9a4 4 0 0 1-3.3 3.8L6 14.5a.7.7 0 0 0-.5.6v.9a.7.7 0 0 0 .5.7h12a.7.7 0 0 0 .5-.7v-.9a.7.7 0 0 0-.5-.6l-2.7-1.7A4 4 0 0 1 12 9z" />
                      <path d="M18.5 17.5 22 21h-2a2 2 0 0 0-2 2v0H6v0a2 2 0 0 0-2-2H2l3.5-3.5" />
                    </svg>
                  )}
                  {cat === 'Popular' && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={isActive ? '#FFFFFF' : '#ff5900'}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4 shrink-0"
                    >
                      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                    </svg>
                  )}
                  {cat === 'Popular' ? 'Popular' : cat}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 3. Vertical Menu List */}
      <main className="flex-grow overflow-y-auto scrollbar-none max-w-md mx-auto w-full px-4 pt-6 pb-28">
        {/* Category Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-syne font-bold text-white tracking-tight">
            {selectedCategory === 'Popular' ? 'Popular Items' : `${selectedCategory} Category`}
          </h2>
          <span className="text-xs text-[#FF5500] font-sans font-bold hover:underline cursor-pointer">
            See all
          </span>
        </div>

        <div className="space-y-6">
          {filteredItems.length > 0 ? (
            filteredItems.map((item, index) => {
              const animClass = index % 2 === 0 ? 'animate-slide-in-left' : 'animate-slide-in-right';
              
              // Calculate dynamic rating and review counts for visual excellence
              const charSum = item.name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
              const rating = ((charSum % 5) * 0.1 + 4.5).toFixed(1);
              const reviews = Math.floor((charSum * 7) % 400 + 80);

              return (
                <div
                  key={item.id}
                  className={`relative w-full aspect-[4/3.1] rounded-[28px] overflow-hidden bg-[#0C0C0E] border border-neutral-800/60 shadow-lg block hover:scale-[1.01] transition-all cursor-pointer group ${animClass}`}
                  style={{ animationDelay: `${index * 120}ms` }}
                >
                  <Link
                    href={`/t/${tableNumber}/menu/${item.id}`}
                    className="absolute inset-0 z-0 block"
                  >
                    <MenuImage src={item.imageUrl} alt={item.name} />
                  </Link>

                  {/* Top Overlay Gradient */}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent pointer-events-none z-10" />

                  {/* Top-Left Pricing and Rating */}
                  <div className="absolute top-4 left-5 z-25 flex flex-col space-y-0.5 pointer-events-none">
                    <span className="text-2xl font-sans font-black text-white leading-none">
                      ${item.price.toFixed(2)}
                    </span>
                    <div className="flex items-center gap-1 text-[10.5px] text-neutral-300 font-sans font-bold">
                      <span className="text-amber-400">★</span>
                      <span>{rating}/5</span>
                      <span className="text-neutral-400 font-medium">({reviews}+ Reviews)</span>
                    </div>
                  </div>

                  {/* Bottom Frosted Glass Pill Overlay */}
                  <div className="absolute bottom-4 left-4 right-4 bg-black/45 backdrop-blur-md border border-white/10 rounded-[22px] p-4 flex items-center justify-between gap-4 z-20">
                    <Link
                      href={`/t/${tableNumber}/menu/${item.id}`}
                      className="flex-grow flex flex-col justify-center min-w-0"
                    >
                      <h3 className="font-sans font-bold text-white text-[15px] leading-snug truncate">
                        {item.name}
                      </h3>
                      <p className="text-[11.5px] text-neutral-300 line-clamp-1 leading-normal font-sans font-medium mt-0.5">
                        {item.description}
                      </p>
                    </Link>

                    {/* Circular arrow icon */}
                    <Link
                      href={`/t/${tableNumber}/menu/${item.id}`}
                      className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#FF5500] shadow-md group-hover:bg-[#FF5500] group-hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="w-4 h-4"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                      </svg>
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16 bg-[#121316] border border-neutral-800 rounded-2xl p-6 animate-scale-up">
              <span className="text-3xl">🍽️</span>
              <h3 className="font-syne font-bold text-white mt-3 text-lg">No items available</h3>
              <p className="text-xs text-neutral-400 mt-1 max-w-[220px] mx-auto font-sans leading-relaxed">
                There are no items currently in this category.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
