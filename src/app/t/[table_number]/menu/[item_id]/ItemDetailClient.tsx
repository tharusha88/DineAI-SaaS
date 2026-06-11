'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/app/actions/cartActions';

interface MenuItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  description: string;
  popular: boolean;
}

interface ItemDetailClientProps {
  item: MenuItem;
  sessionId: string;
  tableNumber: string;
}

export default function ItemDetailClient({
  item,
  sessionId,
  tableNumber,
}: ItemDetailClientProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  const handleAddToCart = () => {
    setError(null);
    const guestToken = localStorage.getItem('dineai_guest_token');

    if (!guestToken) {
      setError('Session expired. Please join the table again.');
      return;
    }

    startTransition(async () => {
      const result = await addToCart({
        sessionId,
        guestToken,
        itemId: item.id,
        quantity,
      });

      if (result.success) {
        // Redirect back to menu after successful add
        router.push(`/t/${tableNumber}/menu`);
      } else {
        setError(result.error || 'Failed to add item to cart.');
      }
    });
  };

  const totalPrice = item.price * quantity;

  // Format the item title to be on two lines if it's Warm Lava Cake
  const displayName = React.useMemo(() => {
    const titleCaseName = item.name.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    if (item.id === 'd1' && titleCaseName.includes(' ')) {
      const spaceIdx = titleCaseName.indexOf(' ');
      return (
        <>
          {titleCaseName.substring(0, spaceIdx)}
          <br />
          {titleCaseName.substring(spaceIdx + 1)}
        </>
      );
    }
    return titleCaseName;
  }, [item.name, item.id]);

  // Generate nutritional/allergen info based on item category/name
  const detailsInfo = React.useMemo(() => {
    const defaultInfo = {
      ingredients: 'Premium selected ingredients, prepared fresh daily by our culinary team.',
      allergens: 'May contain gluten, dairy, or nuts. Please consult your server if you have severe allergies.',
      nutrition: 'Prepared using organic, sustainably-sourced elements.'
    };

    if (item.category === 'Mains') {
      return {
        ingredients: `${item.description} Hand-crafted with select organic toppings.`,
        allergens: 'Contains gluten, dairy. Options for gluten-free substitutes available upon request.',
        nutrition: 'High protein, prepared with non-GMO grains.'
      };
    } else if (item.category === 'Desserts') {
      return {
        ingredients: `${item.description} Infused with natural cane sugars and premium cocoa/extracts.`,
        allergens: 'Contains dairy, eggs, gluten. May contain trace amounts of tree nuts.',
        nutrition: 'Artisanal sweet preparation, vegetarian-friendly.'
      };
    } else if (item.category === 'Beverages') {
      return {
        ingredients: 'Cold-pressed botanical extracts, premium tonic waters, and artisanal infusions.',
        allergens: 'Preservative-free. Natural botanicals.',
        nutrition: 'Low calorie, clean hydration.'
      };
    }
    return defaultInfo;
  }, [item]);

  return (
    <div className="h-full bg-[#FAF6EE] text-text flex flex-col antialiased overflow-hidden relative">
      
      {/* Washi Paper Texture Overlay */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.15] mix-blend-multiply z-0" 
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 250 250' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />

      {/* Faint Bamboo Leaves in Top Right Corner */}
      <div className="absolute top-0 right-0 w-48 h-48 pointer-events-none select-none opacity-[0.08] text-text fill-current z-0">
        <svg viewBox="0 0 200 200" className="w-full h-full">
          <path d="M 200,0 Q 150,50 140,110" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M 180,0 Q 130,40 120,90" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M 140,110 C 120,115 90,105 70,85 C 95,90 125,100 140,110 Z" />
          <path d="M 140,110 C 130,125 100,135 80,125 C 105,125 130,120 140,110 Z" />
          <path d="M 120,90 C 100,95 70,85 50,65 C 75,70 105,80 120,90 Z" />
          <path d="M 120,90 C 110,105 80,115 60,105 C 85,105 110,100 120,90 Z" />
          <path d="M 160,50 C 145,55 120,45 100,30 C 120,35 145,45 160,50 Z" />
        </svg>
      </div>
      
      {/* Dynamic water-color ambient glows */}
      <div className="absolute top-0 left-0 w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />

      {/* 1. Header Navigation Bar */}
      <header className="w-full bg-transparent px-4 pt-8 pb-4 shrink-0 relative z-10 flex items-center justify-between">
        <Link
          href={`/t/${tableNumber}/menu`}
          className="w-12 h-12 rounded-full border border-border-custom/40 bg-accent/5 flex items-center justify-center text-text hover:bg-accent/20 transition-all cursor-pointer shadow-sm z-10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </Link>
        
        {/* Heart/Favorite Button */}
        <button
          className="w-12 h-12 rounded-full border border-border-custom/40 bg-accent/5 flex items-center justify-center text-primary hover:bg-accent/20 transition-all cursor-pointer shadow-sm z-10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-[#B83A1B]">
            <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
          </svg>
        </button>
      </header>

      {/* 2. Scrollable Body Content */}
      <main className="flex-grow overflow-y-auto scrollbar-none px-5 pt-4 pb-24 relative z-10 flex flex-col justify-between">
        
        {/* Title, Price and Description */}
        <div className="space-y-3.5 animate-slide-up">
          <h1 className="text-3xl font-syne font-black tracking-wide text-text leading-tight w-full">
            {displayName}
          </h1>
          {/* Red ink brush stroke under title */}
          <div className="w-28 h-4 text-[#B83A1B] fill-current mt-1 mb-2">
            <svg viewBox="0 0 100 8" className="w-full h-full" preserveAspectRatio="none">
              <path d="M 1.5,5.5 C 1,4.5 3,3 9,2.5 C 20,2 50,4.5 80,3.5 C 92,3 98,1.5 100,1.5 C 97,4 85,5.5 60,6 C 35,6.5 12,6.5 1.5,5.5 Z" />
            </svg>
          </div>
          
          <div className="space-y-1">
            <span className="text-2xl font-sans font-black text-[#B83A1B] block">
              ${item.price.toFixed(2)}
            </span>
            <p className="text-sm text-text/70 leading-relaxed font-medium font-sans">
              {item.description}
            </p>
          </div>
        </div>

        {/* 3. Center Graphic: Ink Wash & Food Image */}
        <div className="relative my-8 flex items-center justify-center shrink-0">
          
          {/* Authentic, Raw, and Bleeding Japanese Sumi-e Ink Wash Brush Stroke with Splatters */}
          <div className="absolute w-[140%] h-[140%] pointer-events-none select-none opacity-90 animate-fade-in delay-200 flex items-center justify-center">
            <svg viewBox="0 0 400 400" className="w-full h-full text-[#1A1A1A] fill-current">
              {/* Outer soft bleed */}
              <path d="M 330,60 C 270,120 180,190 120,260 C 80,310 60,340 40,370 C 80,370 170,320 230,270 C 290,220 350,140 370,90 Z" filter="blur-[25px]" opacity="0.3" />
              {/* Main solid paint stroke */}
              <path d="M 340,65 C 280,125 190,195 130,265 C 90,315 70,345 50,375 C 70,365 150,315 210,265 C 270,215 330,135 350,85 Z" filter="blur-[2px]" />
              {/* Splatters */}
              <circle cx="90" cy="270" r="5" />
              <circle cx="70" cy="310" r="3" />
              <circle cx="110" cy="230" r="4" />
              <circle cx="310" cy="110" r="6" />
              <circle cx="270" cy="150" r="3" />
              <circle cx="350" cy="55" r="4" />
              {/* Textured dry-brush streaks */}
              <path d="M 320,85 Q 220,185 100,305" stroke="#1A1A1A" strokeWidth="4" strokeLinecap="round" opacity="0.85" filter="blur-[1px]" />
              <path d="M 335,70 Q 210,195 80,335" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
            </svg>
          </div>

          {/* Premium Floating Food Image Cutout (Transparent Cutout Effect) */}
          <div className="relative w-64 h-64 group animate-slide-in-left delay-300 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-contain filter drop-shadow-[0_15px_25px_rgba(0,0,0,0.15)] transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        </div>

        {/* 4. Controls & Collapsible Details (Bottom Area) */}
        <div className="space-y-5 animate-slide-up delay-400">
          
          {error && (
            <div className="p-3 bg-primary/10 border border-primary/20 text-primary text-xs rounded-xl text-center font-bold font-sans">
              {error}
            </div>
          )}

          <div className="flex justify-center">
            <div className="relative inline-flex items-center justify-between w-[175px] h-[62px] px-5 text-[#FAF6EE] select-none">
              {/* Distressed Ink Brush Stroke PNG Background */}
              <div className="absolute inset-0 w-full h-full -z-10 scale-x-105 scale-y-105 pointer-events-none select-none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/quantity_stroke.png"
                  alt="Selector background"
                  className="w-full h-full object-fill"
                />
              </div>
              
              <button
                onClick={() => handleQuantityChange(-1)}
                disabled={quantity <= 1 || isPending}
                className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/10 active:scale-90 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed select-none z-10"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
                </svg>
              </button>
              <span className="text-lg font-sans font-black w-6 text-center select-none z-10 text-[#FAF6EE]">
                {quantity}
              </span>
              <button
                onClick={() => handleQuantityChange(1)}
                disabled={isPending}
                className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/10 active:scale-90 transition-all cursor-pointer disabled:opacity-30 select-none z-10"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {/* Primary Action: Add to Cart button (Pill-shape) */}
            <button
              onClick={handleAddToCart}
              disabled={isPending}
              className="w-full py-4.5 px-6 bg-[#B83A1B] hover:bg-[#B83A1B]/95 text-primary-foreground font-black rounded-full shadow-lg hover:shadow-xl active:scale-[0.99] transition-all flex items-center justify-between text-xs tracking-wider cursor-pointer select-none disabled:opacity-75"
            >
              {isPending ? (
                <div className="flex items-center justify-center gap-2 w-full">
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  <span>Adding selection...</span>
                </div>
              ) : (
                <>
                  <span>Add to Cart</span>
                  <span className="font-syne font-black text-sm">${totalPrice.toFixed(2)}</span>
                </>
              )}
            </button>

            {/* Clean Black-Outlined Pill Button 'View Details' */}
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full py-4.5 px-6 border-2 border-[#201E1B] text-[#201E1B] hover:bg-[#201E1B]/5 font-black rounded-full transition-all flex items-center justify-between text-xs tracking-wider cursor-pointer select-none"
            >
              <span className="text-left font-bold">{showDetails ? 'Hide Details' : 'View Details'}</span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
            
            {showDetails && (
              <div className="p-5 border border-border-custom bg-accent/5 rounded-2xl space-y-3.5 text-[11px] font-sans leading-relaxed text-text/75 animate-fade-in font-medium">
                <div>
                  <span className="font-bold text-[9px] uppercase tracking-widest text-primary block mb-0.5">Ingredients</span>
                  <p>{detailsInfo.ingredients}</p>
                </div>
                <div>
                  <span className="font-bold text-[9px] uppercase tracking-widest text-primary block mb-0.5">Allergens</span>
                  <p>{detailsInfo.allergens}</p>
                </div>
                <div>
                  <span className="font-bold text-[9px] uppercase tracking-widest text-primary block mb-0.5">Gastronomy Note</span>
                  <p>{detailsInfo.nutrition}</p>
                </div>
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
