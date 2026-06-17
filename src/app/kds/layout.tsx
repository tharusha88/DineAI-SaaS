import React from 'react';

interface KDSLayoutProps {
    children: React.ReactNode;
}

export default function KDSLayout({ children }: KDSLayoutProps) {
    return (
        <div className="w-full min-h-screen bg-[#0A0A0C] m-0 p-0 block max-w-none">
            {children}
        </div>
    );
}
