'use client';

import React, { useState, useEffect } from 'react';

export default function GuestBranding() {
  const [brandName, setBrandName] = useState('DineAI');
  const [brandLogo, setBrandLogo] = useState<string | null>(null);

  useEffect(() => {
    const savedName = localStorage.getItem('dineai_brand_name');
    const savedLogo = localStorage.getItem('dineai_brand_logo');
    if (savedName) setBrandName(savedName);
    if (savedLogo) setBrandLogo(savedLogo);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center text-center w-full animate-slide-down relative z-10 shrink-0 gap-3">
      {brandLogo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brandLogo}
          alt={brandName}
          className="h-14 max-h-20 object-contain select-none filter drop-shadow-md"
        />
      )}
      <h1 className={`${brandLogo ? 'text-[12px] font-syne font-black uppercase tracking-[0.25em] text-neutral-300 mt-1' : 'text-4xl font-syne font-extrabold tracking-tight text-white'} text-center max-w-[280px] leading-tight select-none`}>
        {brandName === 'DineAI' ? (
          brandLogo ? 'DineAI' : (
            <>
              Dine<span className="text-neutral-200">AI</span>
            </>
          )
        ) : (
          brandName
        )}
      </h1>
    </div>
  );
}
