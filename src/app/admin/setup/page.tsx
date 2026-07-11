'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';

export default function AdminSetupPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [alreadyExists, setAlreadyExists] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Check if an admin already exists in the 'admins' table
  useEffect(() => {
    const check = async () => {
      const { count } = await supabase
        .from('admins')
        .select('id', { count: 'exact', head: true });
      if ((count ?? 0) > 0) {
        setAlreadyExists(true);
        setTimeout(() => router.replace('/admin/login'), 2500);
      }
      setChecking(false);
    };
    check();
  }, [router]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim();
      
      // 1. Create Supabase Auth user
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { display_name: name, role: 'admin' } },
      });
      if (authErr) throw authErr;
      if (!authData.user) throw new Error('Account creation failed.');

      // 2. Insert into 'admins' table for tracking
      const { error: dbErr } = await supabase
        .from('admins')
        .insert([{ id: authData.user.id, name, email: cleanEmail, role: 'admin' }]);
      if (dbErr) throw dbErr;

      setSuccess(true);
      setTimeout(() => router.replace('/admin/login'), 2000);
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin" />
      </div>
    );
  }

  if (alreadyExists) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center text-center px-6">
        <div>
          <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <p className="text-white font-semibold text-sm">Admin account already exists.</p>
          <p className="text-white/40 text-xs mt-1">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center text-center px-6">
        <div>
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-white font-semibold text-sm">Admin account created.</p>
          <p className="text-white/40 text-xs mt-1">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center px-4 font-sans">
      {/* Subtle ambient glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        {/* Logo mark */}
        <div className="mb-8 flex flex-col items-center">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 mb-4">
            <span className="text-black text-xs font-black tracking-tighter select-none">DA</span>
          </div>
          <h1 className="text-white text-xl font-bold tracking-tight">Initial Setup</h1>
          <p className="text-white/30 text-xs mt-1.5 text-center leading-relaxed max-w-[240px]">
            Create the master admin account for DineAI.
          </p>
          <div className="mt-3 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
            <span className="text-amber-400 text-[10px] font-bold uppercase tracking-widest">One-time Setup</span>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-6 backdrop-blur-sm">
          <form onSubmit={handleSetup} className="space-y-4">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-white/40 text-[11px] font-semibold uppercase tracking-wider">Full Name</label>
              <input
                id="admin-setup-name"
                type="text"
                required
                autoComplete="name"
                placeholder="John Silva"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/[0.06] transition-all"
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-white/40 text-[11px] font-semibold uppercase tracking-wider">Email Address</label>
              <input
                id="admin-setup-email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/[0.06] transition-all"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-white/40 text-[11px] font-semibold uppercase tracking-wider">Password</label>
              <input
                id="admin-setup-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/[0.06] transition-all"
              />
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-white/40 text-[11px] font-semibold uppercase tracking-wider">Confirm Password</label>
              <input
                id="admin-setup-confirm"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/[0.06] transition-all"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-500/8 border border-red-500/20 rounded-xl px-4 py-3">
                <p className="text-red-400 text-xs font-medium">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              id="admin-setup-submit"
              type="submit"
              disabled={loading}
              className="w-full bg-amber-500 hover:bg-amber-400 disabled:bg-amber-500/40 disabled:cursor-not-allowed text-black font-bold text-sm py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                'Create Admin Account'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-white/20 text-[11px] mt-6">
          Already have an account?{' '}
          <a href="/admin/login" className="text-amber-400/60 hover:text-amber-400 transition-colors">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
