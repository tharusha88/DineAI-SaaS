'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentUser, getUserRole } from '@/utils/authHelpers';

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

        const checkAuth = async () => {
            const user = await getCurrentUser();
            const role = getUserRole(user);
            if (!user || role !== 'kds') {
                router.replace('/kds/login');
            } else {
                setAuthorized(true);
            }
        };
        checkAuth();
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
