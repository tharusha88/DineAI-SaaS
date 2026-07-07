'use client';

import React, { useState, useEffect } from 'react';
import QRCard from '@/components/admin/QRCard';
import { Plus, Printer } from 'lucide-react';
import { getBaseUrl } from '@/app/actions/urlActions';

export default function QRCenterPage() {
  const [tablesList, setTablesList] = useState<string[]>(['01', '02', '03', '04', '05', '06']);
  const [newTableNum, setNewTableNum] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [baseUrl, setBaseUrl] = useState<string>('http://localhost:3000');

  useEffect(() => {
    getBaseUrl().then(setBaseUrl).catch(console.error);
  }, []);

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const formatted = newTableNum.trim().toUpperCase();
    if (!formatted) return;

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
    <div className="space-y-6 pb-12 font-sans">
      {/* Dynamic @media print CSS */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          header, aside, .action-bar, .page-header, .print-btn-main {
            display: none !important;
          }
          main, html, body {
            padding: 0 !important;
            margin: 0 !important;
            background-color: white !important;
            color: black !important;
          }
          .qr-grid {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 24px !important;
            padding: 20px !important;
          }
          .qr-grid > div {
            break-inside: avoid !important;
            border: 1px solid #ddd !important;
            box-shadow: none !important;
            padding: 20px !important;
          }
        }
      `}} />

      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 dark:border-neutral-900 pb-5 page-header">
        <div className="space-y-0.5">
          <h2 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">
            QR Code Center
          </h2>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500">
            Generate, download, and batch-print QR table cards for guest self-ordering portals.
          </p>
        </div>

        <button
          onClick={handlePrintAll}
          className="print-btn-main h-10 px-4 rounded-xl bg-gray-950 dark:bg-neutral-800 hover:bg-gray-800 dark:hover:bg-neutral-700 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print All QRs</span>
        </button>
      </div>

      {/* Add New Table Code */}
      <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-5 action-bar">
        <p className="text-[10px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em] mb-3 select-none">
          Add New Table Code
        </p>

        <form onSubmit={handleAddTable} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex flex-col gap-1.5">
            <input
              type="text"
              placeholder="e.g. 07, T08, VIP-1..."
              value={newTableNum}
              onChange={(e) => setNewTableNum(e.target.value)}
              required
              className="bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 rounded-xl px-4 h-10 text-[12px] text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-600 transition-colors w-full"
            />
            {errorMsg && (
              <span className="text-[10px] text-rose-500 font-semibold pl-1">
                {errorMsg}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-gray-950 dark:bg-neutral-800 hover:bg-gray-800 dark:hover:bg-neutral-700 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 select-none"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Table</span>
          </button>
        </form>
      </div>

      {/* QR Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5 qr-grid">
        {tablesList.map((tblNum) => (
          <QRCard key={tblNum} tableNumber={tblNum} baseUrl={baseUrl} />
        ))}
      </div>
    </div>
  );
}
