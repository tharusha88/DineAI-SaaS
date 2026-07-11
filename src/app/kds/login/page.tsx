'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithRole, getCurrentUser, getUserRole } from '@/utils/authHelpers';

export default function KDSLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const check = async () => {
      const user = await getCurrentUser();
      if (user && getUserRole(user) === 'kds') {
        router.replace('/kds');
      } else {
        setChecking(false);
      }
    };
    check();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInWithRole(email.trim(), password, 'kds');
      router.replace('/kds');
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-[#B83A1B] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0C] flex items-center justify-center px-4 font-sans">
      {/* Ambient glow — deep red */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[500px] h-[260px] bg-[#B83A1B]/10 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        {/* Logo + Heading */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-2xl bg-[#1e2327] border border-[#B83A1B]/20 flex items-center justify-center mb-4">
            <svg className="w-5 h-5 text-[#B83A1B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
            </svg>
          </div>
          <span className="text-[#B83A1B] text-[10px] font-bold uppercase tracking-widest mb-2 opacity-70">Kitchen Staff</span>
          <h1 className="text-white text-xl font-bold tracking-tight">KDS Portal</h1>
          <p className="text-white/25 text-xs mt-1.5">Sign in to access your station.</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.025] border border-white/[0.06] rounded-2xl p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-white/35 text-[11px] font-semibold uppercase tracking-wider">
                Email Address
              </label>
              <input
                id="kds-login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="chef@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 text-white text-sm placeholder-white/15 focus:outline-none focus:border-[#B83A1B]/40 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-white/35 text-[11px] font-semibold uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  id="kds-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 pr-11 text-white text-sm placeholder-white/15 focus:outline-none focus:border-[#B83A1B]/40 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/40 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/8 border border-red-500/15 rounded-xl px-4 py-3">
                <p className="text-red-400 text-xs">{error}</p>
              </div>
            )}

            <button
              id="kds-login-submit"
              type="submit"
              disabled={loading}
              className="w-full bg-[#B83A1B] hover:bg-[#c94b2c] active:bg-[#a02f12] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                'Open KDS Station'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-white/10 text-[10px] uppercase tracking-widest font-semibold mt-6">
          DineAI · Kitchen Staff Only
        </p>
      </div>
    </div>
  );
}
