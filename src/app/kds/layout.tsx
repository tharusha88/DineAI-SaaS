'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentUser, getUserRole } from '@/utils/authHelpers';
import { supabase } from '@/utils/supabase/client';

interface KDSLayoutProps {
    children: React.ReactNode;
}

export default function KDSLayout({ children }: KDSLayoutProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);
    const [authorized, setAuthorized] = useState(false);

    const isAuthPage = pathname === '/kds/login';

    useEffect(() => {
        setMounted(true);
        if (isAuthPage) return;

        let active = true;

        const checkAuth = async () => {
            // 1. Get session (fast localStorage lookup)
            const { data: { session } } = await supabase.auth.getSession();
            if (!active) return;

            if (session?.user) {
                const role = getUserRole(session.user);
                if (role === 'kds') {
                    setAuthorized(true);
                    return;
                }
            }

            // 2. Fetch user directly from network fallback
            const { data: { user } } = await supabase.auth.getUser();
            if (!active) return;

            if (user) {
                const role = getUserRole(user);
                if (role === 'kds') {
                    setAuthorized(true);
                    return;
                }
            }

            // 3. Listen to auth state transitions
            let resolved = false;
            const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
                if (!active) return;
                if (newSession?.user) {
                    const role = getUserRole(newSession.user);
                    if (role === 'kds') {
                        resolved = true;
                        setAuthorized(true);
                        subscription.unsubscribe();
                        return;
                    }
                }
                if (event === 'INITIAL_SESSION' && !newSession) {
                    resolved = true;
                    router.replace('/kds/login');
                    subscription.unsubscribe();
                }
            });

            // 4. Fallback timeout to prevent blank screens
            setTimeout(() => {
                if (!active || resolved) return;
                subscription.unsubscribe();
                router.replace('/kds/login');
            }, 1200);
        };

        checkAuth();

        return () => {
            active = false;
        };
    }, [pathname, router, isAuthPage]);

    if (!mounted) return null;

    if (isAuthPage) {
        return (
            <div className="w-full min-h-screen bg-[#0A0A0C] m-0 p-0 block max-w-none">
                {children}
            </div>
        );
    }

    if (!authorized) {
        return (
            <div className="w-full min-h-screen bg-[#0A0A0C] flex items-center justify-center m-0 p-0 max-w-none">
                <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-[#B83A1B] animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-[#0A0A0C] m-0 p-0 block max-w-none">
            {children}
        </div>
    );
}
