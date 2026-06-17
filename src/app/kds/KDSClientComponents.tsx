'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { startCookingBatch, completeCookingBatch } from '@/app/actions/kitchenActions';

export function ElapsedTime({ createdAt }: { createdAt: string }) {
  const [elapsed, setElapsed] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const created = new Date(createdAt).getTime();
      const diffMs = Date.now() - created;
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);

      if (diffMins === 0) {
        setElapsed(`${diffSecs}s ago`);
      } else {
        const displaySecs = diffSecs % 60;
        setElapsed(`${diffMins}m ${displaySecs}s ago`);
      }
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [createdAt]);

  return (
    <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-sm">
      <svg className="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      {elapsed}
    </div>
  );
}

export function StartCookingButton({ batchId }: { batchId: string }) {
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    setLoading(true);
    try {
      const res = await startCookingBatch(batchId);
      if (!res.success) {
        alert(res.error || 'Failed to start cooking batch');
      }
    } catch (err) {
      console.error(err);
      alert('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleStart}
      disabled={loading}
      className="w-full bg-[#B83A1B] hover:bg-[#a03217] text-[#F7F5F2] font-semibold py-4 px-6 rounded-lg transition-all duration-200 uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 select-none shadow-lg hover:shadow-orange-950/20 active:scale-[0.98]"
    >
      {loading ? (
        <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
      ) : null}
      {loading ? 'Starting...' : 'Start Cooking'}
    </button>
  );
}

export function CompleteBatchButton({ batchId, chefId }: { batchId: string; chefId: string | null }) {
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    if (!chefId) {
      alert('Cannot complete batch: no assigned chef found.');
      return;
    }
    setLoading(true);
    try {
      const res = await completeCookingBatch(batchId, chefId);
      if (!res.success) {
        alert(res.error || 'Failed to complete cooking batch');
      }
    } catch (err) {
      console.error(err);
      alert('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleComplete}
      disabled={loading || !chefId}
      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-lg transition-all duration-200 uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 select-none shadow-lg hover:shadow-emerald-900/20 active:scale-[0.98]"
    >
      {loading ? (
        <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
      ) : null}
      {loading ? 'Completing...' : 'Mark as Ready'}
    </button>
  );
}

export function KDSRefresher() {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 8000); // refresh every 8 seconds to fetch new orders

    return () => clearInterval(interval);
  }, [router]);

  return null;
}
