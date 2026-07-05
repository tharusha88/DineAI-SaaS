'use client';
import { useState } from 'react';

import { supabase } from '@/utils/supabase/client';

export default function AdminStaffManagement() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const handleAddWaiter = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            // Sign up auth account client-side
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        display_name: name,
                        role: 'waiter'
                    }
                }
            });

            if (authError) throw authError;

            if (authData.user) {
                // Insert metadata profile record into dedicated waiters table
                const { error: dbError } = await supabase
                    .from('waiters')
                    .insert([
                        {
                            id: authData.user.id,
                            name: name,
                            email: email,
                            role: 'waiter'
                        }
                    ]);

                if (dbError) throw dbError;
            }

            setMessage({ type: 'success', text: 'Waiter registered successfully inside Auth and Database!' });
            setName('');
            setEmail('');
            setPassword('');
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'Failed to register waiter' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] p-4 md:p-8 text-slate-900 font-sans">
            <div className="max-w-4xl mx-auto">
                {/* Header Title */}
                <div className="mb-8 border-b border-slate-200 pb-4">
                    <h1 className="text-2xl font-bold uppercase tracking-wider text-slate-800">Staff Management</h1>
                    <p className="text-sm text-slate-500 mt-1">Register and control restaurant onboarded waiters</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Left Description Side */}
                    <div className="md:col-span-1 space-y-3">
                        <h3 className="text-base font-semibold text-[#dfa547]">Onboard New Waiter</h3>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Adding a waiter here will automatically provision an official authentication account inside Supabase Auth and link their profile records into the backend system database.
                        </p>
                    </div>

                    {/* Right Form Side */}
                    <div className="md:col-span-2 bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-2xl p-6">
                        {message.text && (
                            <div className={`mb-4 p-3 rounded-xl text-xs text-center font-medium ${message.type === 'success' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600'
                                }`}>
                                {message.text}
                            </div>
                        )}

                        <form onSubmit={handleAddWaiter} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                                <input
                                    type="text" required value={name} onChange={(e) => setName(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all text-sm placeholder-slate-400"
                                    placeholder="John Doe"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Login Email</label>
                                <input
                                    type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all text-sm placeholder-slate-400"
                                    placeholder="waiter@dineai.com"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Password</label>
                                <input
                                    type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all text-sm placeholder-slate-400"
                                    placeholder="Minimum 6 characters"
                                    minLength={6}
                                />
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="submit" disabled={loading}
                                    className="border border-[#dfa547]/50 text-[#dfa547] bg-transparent hover:bg-[#dfa547]/10 py-2.5 px-6 rounded-xl font-medium tracking-wide uppercase text-xs transition-all disabled:opacity-50 cursor-pointer select-none"
                                >
                                    {loading ? 'Registering...' : 'Add Waiter'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}