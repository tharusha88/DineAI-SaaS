'use client';

import React, { useState } from 'react';
import QRCard from '@/components/admin/QRCard';
import { Plus, Printer } from 'lucide-react';

export default function QRCenterPage() {
  const [tablesList, setTablesList] = useState<string[]>(['01', '02', '03', '04', '05', '06']);
  const [newTableNum, setNewTableNum] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const formatted = newTableNum.trim().toUpperCase();
    if (!formatted) return;

    // Zero-pad numbers if they are pure digits (e.g. 5 -> 05)
    let finalLabel = formatted;
    if (/^\d+$/.test(formatted) && formatted.length === 1) {
      finalLabel = `0${formatted}`;
    }

    if (tablesList.includes(finalLabel)) {
      setErrorMsg(`Table "${finalLabel}" already exists.`);
      return;
    }

    setTablesList((prev) => [...prev, finalLabel].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })));
    setNewTableNum('');
  };

  const handlePrintAll = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Dynamic @media print CSS to hide sidebar/header and layout elements when printing */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Hide app layout structure */
          header, aside, .action-bar, .page-header, .print-btn-main {
            display: none !important;
          }
          /* Remove page scroll paddings */
          main, html, body {
            padding: 0 !important;
            margin: 0 !important;
            background-color: white !important;
            color: black !important;
          }
          /* Standard grid alignment on A4 sheets */
          .qr-grid {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 24px !important;
            padding: 20px !important;
          }
          /* Keep cards fully visible */
          .qr-grid > div {
            break-inside: avoid !important;
            border: 1px solid #ddd !important;
            box-shadow: none !important;
            padding: 20px !important;
          }
        }
      `}} />

      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-gray-800 pb-5 page-header">
        <div className="space-y-0.5">
          <h2 className="text-2xl font-syne font-extrabold text-gray-900 dark:text-white tracking-tight">
            QR Code Center
          </h2>
          <p className="text-xs text-gray-400 dark:text-neutral-500 font-sans">
            Generate, download, and batch-print QR table cards for guest self-ordering portals.
          </p>
        </div>

        <button
          onClick={handlePrintAll}
          className="print-btn-main h-11 px-5 rounded-xl bg-primary hover:bg-[#FF6611] text-white text-xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/20 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print All QRs</span>
        </button>
      </div>

      {/* Action Bar / Form */}
      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-xl p-5 shadow-sm action-bar space-y-3">
        <h3 className="text-xs font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest select-none">
          Add New Table Code
        </h3>

        <form onSubmit={handleAddTable} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex flex-col gap-1.5">
            <input
              type="text"
              placeholder="e.g. 07, T08, VIP-1..."
              value={newTableNum}
              onChange={(e) => setNewTableNum(e.target.value)}
              required
              className="bg-gray-50 border border-gray-200 dark:bg-neutral-900 dark:border-gray-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full"
            />
            {errorMsg && (
              <span className="text-[10px] text-red-500 font-semibold pl-1 font-sans">
                {errorMsg}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-gray-900 text-white dark:bg-neutral-800 dark:hover:bg-neutral-700 hover:bg-gray-800 text-xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Table</span>
          </button>
        </form>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 qr-grid">
        {tablesList.map((tblNum) => (
          <QRCard key={tblNum} tableNumber={tblNum} />
        ))}
      </div>
    </div>
  );
}
