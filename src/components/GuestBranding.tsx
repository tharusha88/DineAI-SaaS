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
    <div className="flex justify-center w-full animate-slide-down relative z-10 shrink-0">
      {brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brandLogo}
          alt={brandName}
          className="h-12 max-h-16 object-contain select-none filter drop-shadow-md"
        />
      ) : (
        <h1 className="text-4xl font-syne font-extrabold tracking-tight text-white select-none">
          {brandName === 'DineAI' ? (
            <>
              Dine<span className="text-neutral-200">AI</span>
            </>
          ) : (
            brandName
          )}
        </h1>
      )}
    </div>
  );
}
