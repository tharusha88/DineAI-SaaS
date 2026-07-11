'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithRole, getCurrentUser, getUserRole } from '@/utils/authHelpers';

export default function WaiterLoginPage() {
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
      if (user && getUserRole(user) === 'waiter') {
        router.replace('/waiter/dashboard');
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
      await signInWithRole(email, password, 'waiter');
      router.replace('/waiter/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0a0c0f] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-[#dfa547] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0c0f] flex items-center justify-center px-4 font-sans">
      {/* Ambient glow — warm gold */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[500px] h-[260px] bg-[#dfa547]/6 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        {/* Logo + Heading */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-2xl bg-[#1e2327] border border-[#dfa547]/20 flex items-center justify-center mb-4">
            {/* Fork & knife icon */}
            <svg className="w-5 h-5 text-[#dfa547]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="text-[#dfa547] text-[10px] font-bold uppercase tracking-widest mb-2 opacity-70">Waiter Portal</span>
          <h1 className="text-white text-xl font-bold tracking-tight">Welcome Back</h1>
          <p className="text-white/25 text-xs mt-1.5">Sign in to access your shift dashboard.</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.025] border border-white/[0.06] rounded-2xl p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-white/35 text-[11px] font-semibold uppercase tracking-wider">
                Email Address
              </label>
              <input
                id="waiter-login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 text-white text-sm placeholder-white/15 focus:outline-none focus:border-[#dfa547]/40 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-white/35 text-[11px] font-semibold uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  id="waiter-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 pr-11 text-white text-sm placeholder-white/15 focus:outline-none focus:border-[#dfa547]/40 transition-all"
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
              id="waiter-login-submit"
              type="submit"
              disabled={loading}
              className="w-full bg-[#dfa547] hover:bg-[#f0b555] active:bg-[#c8903a] disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold text-sm py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                'Start My Shift'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-white/10 text-[10px] uppercase tracking-widest font-semibold mt-6">
          DineAI · Waiter Access Only
        </p>
      </div>
    </div>
  );
}
