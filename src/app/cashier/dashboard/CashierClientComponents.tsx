'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/utils/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { markCashierRequestPaid } from '@/app/actions/cashierActions';

export interface CashierRequest {
    id: string;
    session_id: string;
    amount: number;
    status: string;
    created_at: string;
    table_number: string;
}

interface ToastNotification {
    id: string;
    message: string;
    table: string;
    amount: number;
}

export default function CashierClientDashboard({ initialRequests }: { initialRequests: CashierRequest[] }) {
    const [requests, setRequests] = useState<CashierRequest[]>(initialRequests);
    const [toasts, setToasts] = useState<ToastNotification[]>([]);
    const [processingId, setProcessingId] = useState<string | null>(null);

    useEffect(() => {
        const channel = supabase.channel('cashier_dashboard_changes')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'cashier_requests', filter: 'status=eq.pending' },
                async (payload) => {
                    const newReq = payload.new as any;
                    
                    // Fetch table number
                    const { data: tableData } = await supabase
                        .from('tables')
                        .select('table_number')
                        .eq('id', newReq.table_id)
                        .single();

                    const formattedReq: CashierRequest = {
                        id: newReq.id,
                        session_id: newReq.session_id,
                        amount: newReq.amount,
                        status: newReq.status,
                        created_at: newReq.created_at,
                        table_number: tableData?.table_number || 'Unknown'
                    };

                    setRequests((prev) => {
                        if (prev.some(r => r.id === formattedReq.id)) return prev;
                        return [...prev, formattedReq].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
                    });

                    // Trigger toast
                    const toastId = Math.random().toString(36).substring(7);
                    setToasts(prev => [...prev, {
                        id: toastId,
                        message: `Manual payment requested`,
                        table: formattedReq.table_number,
                        amount: formattedReq.amount
                    }]);

                    // Auto-remove toast after 5s
                    setTimeout(() => {
                        setToasts(prev => prev.filter(t => t.id !== toastId));
                    }, 5000);
                }
            )
            .on(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'cashier_requests' },
                (payload) => {
                    const updated = payload.new as any;
                    if (updated.status === 'completed') {
                        setRequests((prev) => prev.filter(r => r.id !== updated.id));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase]);

    const handleMarkPaid = async (requestId: string) => {
        setProcessingId(requestId);
        const result = await markCashierRequestPaid(requestId);
        if (result.success) {
            setRequests(prev => prev.filter(r => r.id !== requestId));
        } else {
            alert(result.error || 'Failed to mark as paid.');
        }
        setProcessingId(null);
    };

    return (
        <div className="p-6 max-w-7xl mx-auto relative min-h-screen">
            {/* Header */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/10">
                <div>
                    <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
                            Cashier Dashboard
                        </span>
                    </h1>
                    <p className="text-neutral-400 mt-1">Manage manual payment requests in real-time</p>
                </div>
                <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/10">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                    <span className="text-sm font-semibold text-neutral-300">System Live</span>
                </div>
            </div>

            {/* Grid Layout for Requests */}
            {requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[50vh] text-neutral-500">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mb-4 opacity-50">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                    <h3 className="text-xl font-bold text-neutral-400">No Pending Payments</h3>
                    <p className="text-sm">New payment requests will appear here instantly.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    <AnimatePresence>
                        {requests.map((req) => (
                            <motion.div
                                key={req.id}
                                layout
                                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                                className="bg-[#15171E] border border-amber-500/20 rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.5)] flex flex-col"
                            >
                                <div className="bg-amber-500/10 p-4 border-b border-amber-500/20 flex justify-between items-start">
                                    <div>
                                        <p className="text-[11px] text-amber-500 font-extrabold uppercase tracking-wider mb-1">Table</p>
                                        <h2 className="text-xl font-black text-white">{req.table_number}</h2>
                                    </div>
                                    <div className="bg-amber-500/20 text-amber-400 text-[10px] font-extrabold px-2.5 py-1 rounded-md animate-pulse uppercase tracking-wider">
                                        PAYMENT DUE
                                    </div>
                                </div>
                                <div className="p-5 flex-1 flex flex-col justify-center">
                                    <p className="text-[13px] text-neutral-400 font-medium mb-1">Total Amount</p>
                                    <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-400">
                                        ${req.amount.toFixed(2)}
                                    </p>
                                </div>
                                <div className="p-4 bg-black/20 mt-auto">
                                    <button
                                        onClick={() => handleMarkPaid(req.id)}
                                        disabled={processingId === req.id}
                                        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white text-[14px] font-bold py-3 rounded-[14px] transition-all active:scale-95 shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {processingId === req.id ? (
                                            <span className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full"></span>
                                        ) : (
                                            <>
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                                </svg>
                                                Mark as Paid
                                            </>
                                        )}
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* Premium Toast Notifications Container */}
            <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
                <AnimatePresence>
                    {toasts.map(toast => (
                        <motion.div
                            key={toast.id}
                            initial={{ opacity: 0, x: 50, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                            className="bg-[#1C1F26]/95 backdrop-blur-xl border border-amber-500/30 rounded-2xl p-4 shadow-2xl flex items-start gap-4 min-w-[300px] pointer-events-auto"
                        >
                            <div className="bg-amber-500/20 p-2 rounded-full text-amber-400 mt-0.5 animate-pulse">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                    <path fillRule="evenodd" d="M5.25 2.25a3 3 0 0 0-3 3v4.318a3 3 0 0 0 .879 2.121l9.58 9.581c.92.92 2.39 1.186 3.548.428a18.849 18.849 0 0 0 5.441-5.44c.758-1.16.492-2.629-.428-3.548l-9.58-9.581a3 3 0 0 0-2.122-.879H5.25ZM6.375 7.5a1.125 1.125 0 1 0 0-2.25 1.125 1.125 0 0 0 0 2.25Z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div>
                                <h4 className="text-amber-400 font-bold text-sm uppercase tracking-wider">{toast.message}</h4>
                                <p className="text-white font-semibold mt-1">Table {toast.table} <span className="text-neutral-400 font-normal ml-2">(Rs. {toast.amount.toFixed(2)})</span></p>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
}
