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
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-text">
        <div className="w-full max-w-md bg-background rounded-2xl shadow-xl border border-text/10 p-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 text-red-500">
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
            <h1 className="text-2xl font-bold tracking-tight">Table Not Found</h1>
            <p className="text-sm text-text/60">
              The table number <span className="font-semibold text-text">&quot;{table_number}&quot;</span> could not be found or has not been registered.
            </p>
          </div>
          <div className="pt-2">
            <p className="text-xs text-text/50">
              Please try scanning the QR code on your table again, or ask a member of the restaurant staff for assistance.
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

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-text relative overflow-hidden">
      {/* Background Accent Gradients */}
      <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md space-y-8 relative z-10">
        {/* Branding & Table Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2">
            <span className="text-2xl font-black text-primary tracking-wider">
              DineAI
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-text/70 font-medium">
              SaaS
            </span>
          </div>
          
          <div className="flex flex-col items-center">
            <div className="px-4 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold uppercase tracking-wider mb-2">
              Dine-In Portal
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Table {table.table_number}
            </h1>
            <div className="flex items-center gap-1.5 mt-2 text-sm text-text/60">
              <span className={`inline-block w-2.5 h-2.5 rounded-full ${
                activeSession ? 'bg-emerald-500 animate-pulse' : 'bg-text/30'
              }`} />
              <span>
                {activeSession ? 'Active Session' : 'Ready to Start'}
              </span>
            </div>
          </div>
        </div>

        {/* Form Container */}
        <JoinTableForm
          tableNumber={table.table_number}
          tableId={table.id}
          hasActiveSession={!!activeSession}
        />
      </div>
    </main>
  );
}
