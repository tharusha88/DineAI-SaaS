import React from 'react';
import { supabase } from '@/utils/supabase/client';
import JoinTableForm from './JoinTableForm';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function TablePage({ params }: PageProps) {
  const { table_number } = await params;

  // 1. Fetch table details where table_number matches the URL parameter
  const { data: table, error: tableError } = await supabase
    .from('tables')
    .select('*')
    .eq('table_number', table_number)
    .maybeSingle();

  // 2. Render Sleek, Mobile-First 'Table Not Found' Error UI if table doesn't exist
  if (tableError || !table) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center py-10 px-4 bg-background text-text overflow-hidden">
        <div className="w-full max-w-md bg-background rounded-3xl shadow-[0_12px_40px_rgba(0,0,0,0.06)] border border-border-custom p-8 text-center space-y-6 animate-scale-up">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-8 h-8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            </svg>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-serif font-black tracking-tight text-primary">Table Not Found</h1>
            <p className="text-sm text-text/70 leading-relaxed font-sans">
              The table number <span className="font-semibold text-text font-serif">&quot;{table_number}&quot;</span> could not be found or has not been registered.
            </p>
          </div>
          <div className="pt-2 border-t border-border-custom">
            <p className="text-xs text-text/50 font-sans leading-relaxed">
              Please scan the QR code on your table again, or ask a member of the restaurant staff for assistance.
            </p>
          </div>
        </div>
      </main>
    );
  }

  // 3. Fetch the currently active session for this table (if any)
  const { data: activeSession } = await supabase
    .from('sessions')
    .select('*')
    .eq('table_id', table.id)
    .eq('is_active', true)
    .maybeSingle();

  // Dynamic background image loaded from DB if available, falling back to local premium burger
  const backgroundImage = (table as any).background_image_url || '/landing_burger.png';

  return (
    <main className="flex-1 flex flex-col items-center justify-between pt-12 pb-8 px-6 bg-black text-white relative overflow-y-auto w-full h-full select-none">
      {/* Full Screen Glowing Food Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
        {/* Background Image */}
        <img
          src={backgroundImage}
          alt="Premium Food Background"
          className="w-full h-full object-cover opacity-85 scale-[1.05] animate-fade-in-slow"
        />
        {/* Dark vignettes to ensure readability of text and inputs */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/80" />
        
        {/* Ambient Orange Glow overlay centered to make it glow beautifully */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-gradient-to-r from-orange-500/10 to-[#FF5500]/15 blur-[120px]" />
      </div>

      {/* Branding Logo - Text-based premium display styling with Slide-in Down animation */}
      <div className="flex justify-center w-full animate-slide-down relative z-10 shrink-0">
        <h1 className="text-4xl font-syne font-extrabold tracking-tight text-white select-none">
          Dine<span className="text-neutral-200">AI</span>
        </h1>
      </div>

      {/* Form Container */}
      <div className="w-full max-w-sm relative z-10 flex-grow flex flex-col justify-end pb-4">
        <JoinTableForm
          tableNumber={table.table_number}
          tableId={table.id}
          hasActiveSession={!!activeSession}
        />
      </div>
    </main>
  );
}
