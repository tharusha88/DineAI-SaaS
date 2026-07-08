'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import {
    Search,
    BookOpen,
    Check,
    X,
    ShieldAlert,
    LayoutDashboard,
    Grid,
    ClipboardList,
    Bell,
    Settings,
    HelpCircle,
    Volume2,
    VolumeX,
    LogOut,
    DollarSign,
    Clock,
    Loader2
} from 'lucide-react';

interface MenuItem {
    id: string;
    name: string;
    price: number;
    category: string;
    description: string;
    is_available: boolean;
}

const navSections = [
    {
        category: 'CORE NAV',
        items: [
            { label: 'Dashboard', href: '/waiter/dashboard', icon: LayoutDashboard },
            { label: 'Tables', href: '/waiter/dashboard/tables', icon: Grid },
            { label: 'Orders', href: '/waiter/dashboard/orders', icon: ClipboardList },
            { label: 'Digital Menu', href: '/waiter/dashboard/menu', icon: BookOpen },
        ],
    },
    {
        category: 'MY STATION',
        items: [
            { label: 'My Shift', href: '/waiter/dashboard/shift', icon: Clock },
            { label: 'Tips & Earnings', href: '/waiter/dashboard/earnings', icon: DollarSign },
            { label: 'Notifications', href: '/waiter/dashboard/notifications', icon: Bell },
        ],
    },
    {
        category: 'SYSTEM',
        items: [
            { label: 'Settings', href: '/waiter/dashboard/settings', icon: Settings },
            { label: 'Help', href: '/waiter/dashboard/help', icon: HelpCircle },
        ],
    },
];

export default function WaiterMenuPage() {
    const pathname = usePathname();
    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [categories, setCategories] = useState<string[]>(['All']);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);

    // Fetch active waiter session
    useEffect(() => {
        const fetchWaiterSession = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                setCurrentWaiter(user);
            } catch (err) {
                console.error("Failed to load waiter session:", err);
            }
        };
        fetchWaiterSession();
    }, []);

    // Fetch menu items from Supabase database
    useEffect(() => {
        const fetchMenu = async () => {
            try {
                setLoading(true);
                const { data, error } = await supabase
                    .from('menu_items')
                    .select('id, name, price, category, description, is_available:available')
                    .order('name', { ascending: true });

                if (error) throw error;
                if (data) {
                    setMenuItems(data as MenuItem[]);
                    // Extract unique categories and sort them
                    const uniqueCats = Array.from(new Set(data.map((item: any) => item.category))) as string[];
                    setCategories(['All', ...uniqueCats.sort()]);
                }
            } catch (err: any) {
                console.error('Error fetching menu items:', err);
                setErrorMsg(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchMenu();
    }, []);

    const handleLogout = async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            window.location.href = '/';
        } catch (err: any) {
            console.error('Error logging out:', err);
            setErrorMsg(err.message);
        }
    };

    const formatPrice = (price: number) => {
        return `Rs. ${Number(price).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    };

    const filteredItems = menuItems.filter((item) => {
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="flex min-h-screen bg-[url('/bg-waiter.png')] bg-cover bg-center bg-no-repeat relative text-slate-100 font-sans selection:bg-[#dfa547] selection:text-black z-[99999] w-full overflow-hidden">
            {/* Blending glassmorphic backdrop overlay */}
            <div className="absolute inset-0 bg-[#252b31]/85 backdrop-blur-[4px] -z-10" />

            {/* Left Navigation Sidebar */}
            <aside className="w-64 bg-[#1e2327]/90 backdrop-blur-md border-r border-slate-700/30 flex flex-col p-5 space-y-6 hidden md:flex relative z-20 shrink-0">
                {/* Brand Logo Area */}
                <div className="flex items-center gap-2 px-2 py-4">
                    <span className="text-xl font-black tracking-wider uppercase font-syne text-[#dfa547]">
                        DineAI
                    </span>
                    <span className="text-[9px] bg-slate-800 text-slate-400 font-semibold px-1.5 py-0.5 rounded border border-slate-700/40 tracking-wider">
                        STAFF
                    </span>
                </div>

                {/* Nav Stack */}
                <nav className="flex-1 space-y-4">
                    {navSections.map((section, idx) => (
                        <div key={section.category} className="space-y-1">
                            <p className={`text-[9px] font-black text-slate-500 uppercase tracking-[0.12em] px-2.5 pb-1.5 select-none ${idx > 0 ? 'pt-4' : 'pt-0'}`}>
                                {section.category}
                            </p>
                            {section.items.map((item) => {
                                const IconComponent = item.icon;
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className={`flex items-center gap-3 py-2 text-sm transition-colors ${isActive
                                                ? 'border-l-2 border-[#dfa547] pl-2 text-[#dfa547] font-semibold'
                                                : 'text-slate-400 hover:text-slate-100 pl-2.5'
                                            }`}
                                    >
                                        <IconComponent className="w-4 h-4" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {/* Sound Alert Toggle & Logout at sidebar bottom */}
                <div className="border-t border-slate-700/30 pt-4 space-y-2">
                    <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-bold tracking-wider uppercase transition-all duration-300 shadow-md cursor-pointer select-none ${soundEnabled
                            ? 'bg-zinc-800/60 border-zinc-700/50 text-[#dfa547] hover:bg-zinc-800 hover:border-zinc-600'
                            : 'bg-zinc-900/40 border-zinc-800/60 text-slate-500 hover:bg-zinc-900 hover:text-slate-400'
                            }`}
                    >
                        <div className="flex items-center gap-2">
                            {soundEnabled ? (
                                <Volume2 className="w-4 h-4 animate-pulse text-[#dfa547]" />
                            ) : (
                                <VolumeX className="w-4 h-4 text-slate-500" />
                            )}
                            <span>Chime</span>
                        </div>
                        <span className="text-[10px] opacity-75">{soundEnabled ? 'ON' : 'MUTED'}</span>
                    </button>

                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-zinc-800/60 bg-zinc-900/40 text-slate-400 hover:bg-zinc-800 hover:border-zinc-600 hover:text-slate-100 text-xs font-bold tracking-wider uppercase transition-all duration-300 shadow-md cursor-pointer select-none"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Workspace Panel */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                <main className="flex-1 p-4 md:p-8 overflow-y-auto relative z-10 flex flex-col min-h-0">
                    {/* Top Global Actions Utility Bar */}
                    <div className="flex items-center justify-between w-full pb-4 mb-6 border-b border-slate-700/20 shrink-0">
                        <div>
                            <h1 className="text-xs font-bold text-slate-350 tracking-wider uppercase flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                                </span>
                                Waiter Dashboard
                            </h1>
                            <p className="text-[10px] text-slate-400 mt-0.5 leading-none font-medium">
                                Live floor assistance and ready food tracking.
                            </p>
                        </div>

                        {/* Right Side Utilities */}
                        <div className="flex items-center gap-4">
                            {/* Waiter Profile Avatar */}
                            <div className="flex items-center gap-2.5 select-none">
                                <div className="flex flex-col items-end hidden sm:flex">
                                    <span className="text-[10px] font-bold text-slate-200">
                                        {currentWaiter?.user_metadata?.display_name || currentWaiter?.email || 'Staff Waiter'}
                                    </span>
                                    <span className="text-[8px] text-slate-500 font-semibold tracking-wider uppercase">
                                        On Shift
                                    </span>
                                </div>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={currentWaiter?.user_metadata?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"}
                                    alt="Waiter Profile"
                                    className="w-8 h-8 rounded-full border border-slate-600/50 object-cover"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Main Content Panel: Digital Menu */}
                    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pb-4">
                        {/* Title Row */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 shrink-0">
                            <div className="flex items-center gap-3">
                                <BookOpen className="w-6 h-6 text-[#dfa547]" />
                                <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                    Digital Menu
                                </h2>
                            </div>

                            {/* Search bar */}
                            <div className="relative w-full sm:w-72">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search dish name..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 bg-[#181f25] border border-slate-750/40 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#dfa547]/50 focus:ring-1 focus:ring-[#dfa547]/30 transition-all"
                                />
                            </div>
                        </div>

                        {/* Category filtering pills */}
                        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-none shrink-0">
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${selectedCategory === cat
                                            ? 'bg-[#dfa547] text-black shadow-md shadow-[#dfa547]/10'
                                            : 'bg-[#1e2327] text-slate-400 border border-slate-800/80 hover:text-slate-200 hover:border-slate-700/40'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        {/* Error Message banner */}
                        {errorMsg && (
                            <div className="mb-6 bg-red-950/20 border border-red-900/30 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                                <div className="flex-1 font-medium">{errorMsg}</div>
                            </div>
                        )}

                        {/* Grid list of items */}
                        {loading ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-500">
                                <Loader2 className="w-8 h-8 animate-spin text-[#dfa547] mb-4" />
                                <p className="text-xs font-medium">Fetching digital menu items...</p>
                            </div>
                        ) : filteredItems.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-500">
                                <BookOpen className="w-10 h-10 text-slate-700 mb-3" />
                                <p className="text-sm font-semibold">No menu items found</p>
                                <p className="text-xs text-slate-500 mt-1">Try resetting search filter criteria.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredItems.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700/40 transition-colors shadow-lg"
                                    >
                                        <div>
                                            <div className="flex justify-between items-start gap-3 mb-2">
                                                <h3 className="text-base font-bold text-slate-200 leading-snug">
                                                    {item.name}
                                                </h3>
                                                <span className="text-xs font-bold text-[#dfa547] bg-[#dfa547]/10 px-2.5 py-0.5 rounded-lg border border-[#dfa547]/20 whitespace-nowrap">
                                                    {formatPrice(item.price)}
                                                </span>
                                            </div>

                                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-3">
                                                {item.category}
                                            </span>

                                            <p className="text-xs text-slate-400 line-clamp-3 mb-5 leading-relaxed">
                                                {item.description}
                                            </p>
                                        </div>

                                        <div className="border-t border-slate-800/60 pt-4 flex items-center justify-between">
                                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                                Status
                                            </span>

                                            {item.is_available ? (
                                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                                                    <Check className="w-3.5 h-3.5" />
                                                    Available
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20">
                                                    <X className="w-3.5 h-3.5" />
                                                    Out of Stock
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
