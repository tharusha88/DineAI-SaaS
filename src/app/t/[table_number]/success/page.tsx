import React from 'react';
import Link from 'next/link';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function SuccessPage({ params }: PageProps) {
  const { table_number } = await params;

  return (
    <main className="flex-1 flex flex-col items-center justify-center py-10 px-4 bg-background text-text relative overflow-hidden">
      {/* Zen Red Sun / Ambient Circular Accent */}
      <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-primary/10 border border-primary/5 mix-blend-multiply filter blur-2xl opacity-30 pointer-events-none animate-fade-in" />

      {/* Decorative vertical divider line (Japanese Calligraphy grid aesthetic) */}
      <div className="absolute right-6 top-0 bottom-0 w-[1px] bg-border-custom pointer-events-none opacity-40 hidden md:block" />

      <div className="w-full max-w-md bg-background/40 backdrop-blur-xl rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-border-custom p-8 text-center space-y-8 relative z-10 animate-scale-up">
        {/* Animated Checkmark Icon container */}
        <div className="flex justify-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 text-primary border border-primary/20 relative shadow-[0_0_30px_rgba(184,58,27,0.1)] animate-bounce-check">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3.5}
              stroke="currentColor"
              className="w-9 h-9"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          </div>
        </div>

        {/* Message */}
        <div className="space-y-3.5 animate-slide-up delay-200">
          <div className="px-3.5 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[9px] font-black uppercase tracking-widest max-w-[120px] mx-auto font-sans">
            Success
          </div>
          <h1 className="text-3xl font-serif font-bold tracking-tight text-text">
            Sent to Kitchen!
          </h1>
          <p className="text-xs text-text/60 max-w-[280px] mx-auto leading-relaxed font-sans font-medium">
            Our culinary team has received your order and is starting prep. Sit back, relax, and your gastronomy selection will be served shortly.
          </p>
        </div>

        {/* Table identifier card */}
        <div className="bg-accent/25 border border-border-custom rounded-2xl py-3.5 px-5 max-w-[180px] mx-auto flex flex-col items-center animate-slide-up delay-300">
          <span className="text-[9px] uppercase font-black text-text/40 tracking-widest font-sans">
            Dining Station
          </span>
          <span className="text-lg font-serif font-bold text-primary mt-0.5">
            Table {table_number}
          </span>
        </div>

        {/* Return Button */}
        <div className="pt-2 animate-slide-up delay-400">
          <Link
            href={`/t/${table_number}/menu`}
            className="w-full inline-flex items-center justify-center bg-primary hover:bg-primary/95 text-primary-foreground font-black rounded-xl py-4 px-6 shadow-md hover:shadow-lg active:scale-[0.99] transition-all gap-2 text-xs uppercase tracking-widest font-sans cursor-pointer select-none"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-3.5 h-3.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            <span>Return to Menu</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
