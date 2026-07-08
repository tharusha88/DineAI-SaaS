'use client';

import React, { useState, useMemo } from 'react';

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  imageUrl: string;
  popular: boolean;
}

const DUMMY_MENU: MenuItem[] = [
  {
    id: 'm1',
    name: 'Truffle Butter Burger',
    price: 18.99,
    category: 'Mains',
    description: 'Aged beef patty, black truffle butter, caramelized onions, and gruyère cheese on a toasted brioche bun.',
    imageUrl: '/truffle_burger.jpg',
    popular: true,
  },
  {
    id: 'm2',
    name: 'Spicy Rigatoni Alla Vodka',
    price: 21.50,
    category: 'Mains',
    description: 'House-made rigatoni tossed in a creamy vodka sauce infused with calabrian chiles and topped with fresh basil.',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 's1',
    name: 'Crispy Brussels Sprouts',
    price: 11.00,
    category: 'Starters',
    description: 'Tossed in a sweet chili glaze, finished with toasted sesame seeds and fresh lime zest.',
    imageUrl: 'https://images.unsplash.com/photo-1608039783021-d11e80eddf46?auto=format&fit=crop&w=600&q=80',
    popular: true,
  },
  {
    id: 's2',
    name: 'Tuna Tartare Tacos',
    price: 16.00,
    category: 'Starters',
    description: 'Ahi tuna, avocado crema, soy-ginger glaze in crispy wonton shells (3 pieces).',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 'b1',
    name: 'Rosemary Paloma',
    price: 14.00,
    category: 'Beverages',
    description: 'Reposado tequila, fresh grapefruit juice, lime, rosemary simple syrup, and sparkling water.',
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 'b2',
    name: 'Cold Brew Espresso Tonic',
    price: 6.50,
    category: 'Beverages',
    description: 'Double shot of single-origin espresso, premium tonic water, and a twist of orange peel.',
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 'd1',
    name: 'Warm Lava Cake',
    price: 12.00,
    category: 'Desserts',
    description: 'Decadent chocolate cake with a molten center, served with Madagascan vanilla bean gelato.',
    imageUrl: '/warm_lava_cake.png?v=4',
    popular: true,
  }
];

const CATEGORIES = ['All', 'Mains', 'Starters', 'Beverages', 'Desserts'];

interface MenuContainerProps {
  tableNumber: string;
}

export default function MenuContainer({ tableNumber }: MenuContainerProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [brandName, setBrandName] = useState('DineAI');
  const [brandLogo, setBrandLogo] = useState<string | null>(null);

  React.useEffect(() => {
    const savedName = localStorage.getItem('dineai_brand_name');
    const savedLogo = localStorage.getItem('dineai_brand_logo');
    if (savedName) setBrandName(savedName);
    if (savedLogo) setBrandLogo(savedLogo);
  }, []);

  // Client-side filtering logic
  const filteredItems = useMemo(() => {
    return DUMMY_MENU.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Cart operations
  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => {
      const current = prev[id] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const totalCartItems = useMemo(() => {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  }, [cart]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 pb-24">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-b border-zinc-200/50 dark:border-zinc-800/50 px-4 py-4 transition-all">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 mb-0.5">
              {brandLogo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brandLogo} alt="Logo" className="h-5 object-contain select-none" />
              )}
              <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                {brandName} {brandLogo ? '' : 'portal'}
              </span>
            </div>
            <h1 className="text-lg font-black tracking-tight flex items-center gap-1.5 mt-0.5">
              <span>Table {tableNumber}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-normal border border-zinc-200/50 dark:border-zinc-700/50">
                Menu
              </span>
            </h1>
          </div>

          {/* Floating Cart Button */}
          <button className="relative p-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all cursor-pointer">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
              />
            </svg>
            {totalCartItems > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-black text-white ring-2 ring-white dark:ring-zinc-900 animate-scale-in">
                {totalCartItems}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-md mx-auto px-4 mt-6 space-y-6">
        {/* Search Bar */}
        <div className="relative">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search delicious dishes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm shadow-sm"
          />
        </div>

        {/* Categories Bar */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-primary text-white shadow-md shadow-primary/10'
                    : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Menu Grid */}
        <div className="space-y-4">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className="flex bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden shadow-sm border border-zinc-200/40 dark:border-zinc-800/60 p-3 gap-4 hover:shadow-md transition-all duration-350 relative"
                >
                  {/* Item Image */}
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-zinc-100 dark:bg-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    {item.popular && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-primary/90 text-[9px] font-black text-white uppercase rounded-md tracking-wider">
                        ★ Pop
                      </span>
                    )}
                  </div>

                  {/* Item Details */}
                  <div className="flex flex-col justify-between flex-grow">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm md:text-base leading-snug line-clamp-1">
                          {item.name}
                        </h3>
                        <span className="font-black text-primary text-sm shrink-0">
                          Rs. {item.price.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {/* Add / Action Row */}
                    <div className="flex items-center justify-end mt-2">
                      {qty > 0 ? (
                        <div className="flex items-center gap-3 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 rounded-full px-2 py-1 shadow-sm">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            className="p-1 rounded-full text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all cursor-pointer"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={3}
                              stroke="currentColor"
                              className="w-3.5 h-3.5"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                            </svg>
                          </button>
                          <span className="text-xs font-black text-zinc-800 dark:text-zinc-250 w-4 text-center">
                            {qty}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            className="p-1 rounded-full text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all cursor-pointer"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={3}
                              stroke="currentColor"
                              className="w-3.5 h-3.5"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="px-3.5 py-1.5 bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-full shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer flex items-center gap-1"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={3}
                            stroke="currentColor"
                            className="w-3 h-3"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                          </svg>
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-250/20 dark:border-zinc-800/50 p-6">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-10 h-10 text-zinc-400 mx-auto mb-3"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.182 16.318A4.486 4.486 0 0 0 12.016 15a4.486 4.486 0 0 0-3.198 1.318M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Z"
                />
              </svg>
              <h3 className="font-bold text-zinc-800 dark:text-zinc-200">No items match your search</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Try browsing a different category or refining your search term.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
