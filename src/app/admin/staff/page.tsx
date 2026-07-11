'use client';
import { useState, useEffect } from 'react';

import { supabase } from '@/utils/supabase/client';

export default function AdminStaffManagement() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'waiter' | 'cashier' | 'kds'>('waiter');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [isEmailDirty, setIsEmailDirty] = useState(false);

    // For Chef routing
    const [menuItems, setMenuItems] = useState<any[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [selectedItems, setSelectedItems] = useState<string[]>([]);

    useEffect(() => {
        const fetchMenuItems = async () => {
            const { data } = await supabase.from('menu_items').select('id, name, category');
            if (data) {
                setMenuItems(data);
                const uniqueCategories = Array.from(new Set(data.map((item: any) => item.category)));
                setCategories(uniqueCategories);
            }
        };
        fetchMenuItems();
    }, []);

    // Auto-generate email based on name and role
    useEffect(() => {
        if (!isEmailDirty || email.trim() === '') {
            if (name.trim()) {
                const baseName = name.trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
                const rolePrefix = role === 'kds' ? 'chef' : role;
                setEmail(`${rolePrefix}${baseName}@dineai.com`);
                setIsEmailDirty(false);
            } else {
                setEmail('');
            }
        }
    }, [name, role]); // Removed isEmailDirty and email to prevent extra loops, we only want to generate when name or role changes.

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        const showMessage = (type: string, text: string) => {
            setMessage({ type, text });
            const scrollContainer = document.getElementById('admin-main-scroll');
            if (scrollContainer) {
                scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        };

        if (!name.trim()) {
            showMessage('error', 'Please enter the full name for this staff member.');
            setLoading(false);
            return;
        }
        if (!email.trim() || !email.includes('@')) {
            showMessage('error', 'Please enter a valid email address.');
            setLoading(false);
            return;
        }
        if (password.length < 6) {
            showMessage('error', 'Password must be at least 6 characters long.');
            setLoading(false);
            return;
        }

        try {
            // Sign up auth account with selected role metadata
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        display_name: name,
                        role,
                    }
                }
            });

            if (authError) throw authError;

            if (authData.user) {
                // Insert into the correct table based on role
                if (role === 'kds') {
                    const { error: dbError } = await supabase
                        .from('kitchen_staff')
                        .insert([{ 
                            auth_id: authData.user.id, 
                            name, 
                            email, 
                            role: 'kds',
                            assigned_categories: selectedCategories,
                            assigned_items: selectedItems
                        }]);
                    if (dbError) throw dbError;
                } else {
                    const tableName = role === 'cashier' ? 'cashiers' : 'waiters';
                    const { error: dbError } = await supabase
                        .from(tableName)
                        .insert([{ id: authData.user.id, name, email, role }]);
                    if (dbError) throw dbError;
                }
            }

            showMessage('success', `${role === 'kds' ? 'Chef' : role.charAt(0).toUpperCase() + role.slice(1)} registered successfully!`);
            setName('');
            setEmail('');
            setPassword('');
            setRole('waiter');
            setSelectedCategories([]);
            setSelectedItems([]);
            setIsEmailDirty(false);
        } catch (error: any) {
            showMessage('error', error.message || 'Failed to register staff');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-3 pb-6 font-sans">
            <div className="max-w-6xl">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 items-start">
                    {/* Left Description Side */}
                    <div className="md:col-span-1 space-y-4">
                        {/* Header Title */}
                        <div className="pb-2 border-b border-gray-100 dark:border-neutral-900">
                            <h1 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">Staff Management</h1>
                            <p className="text-[11px] text-gray-400 dark:text-neutral-500 mt-0.5">Register and control onboarded staff</p>
                        </div>

                        <div className="bg-white dark:bg-neutral-900/20 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-3 shadow-sm space-y-1.5">
                            <h3 className="text-[11px] font-bold text-gray-800 dark:text-neutral-200 uppercase tracking-wider">Onboard New Staff</h3>
                            <p className="text-[11px] text-gray-500 dark:text-neutral-500 leading-relaxed">
                                Adding a staff member here will automatically provision an official authentication account inside Supabase Auth and link their profile records into the backend system database.
                            </p>
                        </div>
                    </div>

                    {/* Right Form Side */}
                    <div className="md:col-span-2 bg-white dark:bg-neutral-900/20 border border-gray-100 dark:border-neutral-800/60 shadow-sm rounded-2xl p-4">
                        {message.text && (
                            <div className={`mb-4 p-3 rounded-xl text-xs text-center font-medium ${message.type === 'success' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600'
                                }`}>
                                {message.text}
                            </div>
                        )}

                        <form onSubmit={handleAddStaff} noValidate autoComplete="off" className="space-y-4">
                            {/* Role selector */}
                            <div>
                                <label className="block text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-1.5">Staff Role</label>
                                <div className="flex bg-gray-50 dark:bg-neutral-900 p-1 rounded-xl border border-gray-200/80 dark:border-neutral-800">
                                    {(['waiter', 'cashier', 'kds'] as const).map((r) => (
                                        <button
                                            key={r}
                                            type="button"
                                            onClick={() => setRole(r)}
                                            className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer select-none ${
                                                role === r
                                                    ? 'bg-white dark:bg-neutral-800 shadow-sm text-primary ring-1 ring-gray-200/50 dark:ring-neutral-700/50'
                                                    : 'text-gray-400 hover:text-gray-600 dark:text-neutral-500 dark:hover:text-neutral-300'
                                            }`}
                                        >
                                            {r === 'kds' ? 'CHEF' : r}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-1.5">Full Name</label>
                                <input
                                    type="text" required value={name} onChange={(e) => setName(e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 rounded-xl px-4 h-9 text-[12px] text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-600 transition-colors"
                                    placeholder="John Doe"
                                />
                            </div>

                            <div>
                                <label className="block text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-1.5">Login Email</label>
                                <input
                                    type="email" required value={email} onChange={(e) => {
                                        setEmail(e.target.value);
                                        setIsEmailDirty(e.target.value !== '');
                                    }}
                                    autoComplete="off"
                                    className="w-full bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 rounded-xl px-4 h-9 text-[12px] text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-600 transition-colors"
                                    placeholder={`${role === 'kds' ? 'chef' : role}@dineai.com`}
                                />
                            </div>

                            <div>
                                <label className="block text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-1.5">Password</label>
                                <input
                                    type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 rounded-xl px-4 h-9 text-[12px] text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-600 transition-colors"
                                    placeholder="Minimum 6 characters"
                                    minLength={6}
                                />
                            </div>

                            {/* Chef Routing Options */}
                            {role === 'kds' && (
                                <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-neutral-800">
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="block text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">Assign Categories (Optional)</label>
                                            <div className="flex items-center gap-1.5 pt-0.5">
                                                <button type="button" onClick={() => setSelectedCategories(categories)} className="text-[11px] font-medium text-slate-500 hover:text-[#dfa547] transition-colors tracking-wide">Select All</button>
                                                <span className="text-slate-300 text-[10px] select-none">/</span>
                                                <button type="button" onClick={() => setSelectedCategories([])} className="text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors tracking-wide">Clear</button>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {categories.map((cat) => {
                                                const isSelected = selectedCategories.includes(cat);
                                                return (
                                                    <button
                                                        type="button"
                                                        key={cat}
                                                        onClick={() => {
                                                            if (isSelected) {
                                                                setSelectedCategories(selectedCategories.filter((c) => c !== cat));
                                                            } else {
                                                                setSelectedCategories([...selectedCategories, cat]);
                                                            }
                                                        }}
                                                        className={`px-3 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                                            isSelected ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-white dark:bg-neutral-800 border-gray-200/80 dark:border-neutral-700 text-gray-600 dark:text-neutral-400 hover:border-gray-300 dark:hover:border-neutral-600'
                                                        }`}
                                                    >
                                                        {cat}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <div className="flex items-start gap-2 mt-4 text-slate-400">
                                            <svg className="w-3.5 h-3.5 shrink-0 mt-[2px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <p className="text-[11px] leading-relaxed">
                                                Leave selections blank to create a <span className="font-semibold text-slate-700">Master KDS</span> that receives all incoming orders.
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="block text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">Assign Specific Items (Optional)</label>
                                            <div className="flex items-center gap-1.5 pt-0.5">
                                                <button type="button" onClick={() => setSelectedItems(menuItems.map(i => i.id))} className="text-[11px] font-medium text-slate-500 hover:text-[#dfa547] transition-colors tracking-wide">Select All</button>
                                                <span className="text-slate-300 text-[10px] select-none">/</span>
                                                <button type="button" onClick={() => setSelectedItems([])} className="text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors tracking-wide">Clear</button>
                                            </div>
                                        </div>
                                        <div className="max-h-40 overflow-y-auto border border-gray-200/80 dark:border-neutral-800 rounded-xl p-1.5 bg-gray-50 dark:bg-neutral-900 space-y-1">
                                            {menuItems.map((item) => {
                                                const isSelected = selectedItems.includes(item.id);
                                                return (
                                                    <label key={item.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors border border-transparent hover:border-slate-100">
                                                        <input 
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={(e) => {
                                                                if (e.target.checked) setSelectedItems([...selectedItems, item.id]);
                                                                else setSelectedItems(selectedItems.filter((id) => id !== item.id));
                                                            }}
                                                            className="w-4 h-4 text-[#dfa547] rounded border-slate-300 focus:ring-[#dfa547]"
                                                        />
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-semibold text-slate-700">{item.name}</span>
                                                            <span className="text-[10px] text-slate-400">{item.category}</span>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end pt-3 mt-1 border-t border-gray-100 dark:border-neutral-800">
                                <button
                                    type="submit" disabled={loading}
                                    className="bg-primary hover:bg-[#FF6611] text-white shadow-lg shadow-primary/20 hover:shadow-primary/40 py-2.5 px-6 rounded-xl font-bold tracking-[0.15em] uppercase text-[10px] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed select-none flex items-center gap-2"
                                >
                                    {loading ? (
                                        <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                    ) : null}
                                    {loading ? 'Registering...' : `Add ${role === 'kds' ? 'Chef' : role.charAt(0).toUpperCase() + role.slice(1)}`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}