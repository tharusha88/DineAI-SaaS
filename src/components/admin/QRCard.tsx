'use client';

import React from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Printer } from 'lucide-react';

interface QRCardProps {
  tableNumber: string;
  baseUrl: string;
}

export default function QRCard({ tableNumber, baseUrl }: QRCardProps) {
  // Enforce customer app routing URL based on provided base URL
  const qrUrl = `${baseUrl}/t/${tableNumber}`;

  const downloadQR = () => {
    const canvas = document.getElementById(`qr-canvas-${tableNumber}`) as HTMLCanvasElement;
    if (!canvas) return;
    
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `DineAI_QR_Table_${tableNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const printSingleQR = () => {
    // Open a simple window containing only the QR code for printing
    const printWindow = window.open('', '_blank', 'width=600,height=600');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR - Table ${tableNumber}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              font-family: sans-serif;
              background-color: white;
              color: black;
            }
            .container {
              border: 2px solid #ccc;
              border-radius: 20px;
              padding: 40px;
              text-align: center;
              box-shadow: 0 4px 10px rgba(0,0,0,0.1);
            }
            h1 {
              font-size: 28px;
              margin-top: 25px;
              margin-bottom: 5px;
            }
            p {
              font-size: 14px;
              color: #666;
              margin: 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <img src="${(document.getElementById(`qr-canvas-${tableNumber}`) as HTMLCanvasElement)?.toDataURL('image/png')}" width="250" height="250" />
            <h1>Table ${tableNumber}</h1>
            <p>Scan to view Menu & Order</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-sm hover:shadow-md transition-all flex flex-col items-center gap-2.5 text-gray-900 select-none">
      
      {/* QR Code Container (Strict white background) */}
      <div className="bg-white p-2.5 rounded-xl border border-gray-100 flex items-center justify-center">
        <QRCodeCanvas
          id={`qr-canvas-${tableNumber}`}
          value={qrUrl}
          size={110}
          level="H"
          includeMargin={false}
        />
      </div>

      {/* Label and Information */}
      <div className="text-center space-y-0.5 w-full border-t border-slate-100 dark:border-neutral-800/65 mt-2.5 pt-2.5">
        <h5 className="text-sm font-syne font-black text-gray-900 dark:text-white leading-tight">
          Table {tableNumber}
        </h5>
        <span className="text-[9px] text-gray-400 font-sans font-bold uppercase tracking-wider block">
          Scan to Order
        </span>
      </div>

      {/* Actions (Download / Print icons) - Hidden during global page prints */}
      <div className="flex items-center gap-2 w-full pt-2 border-t border-gray-100 print:hidden">
        <button
          onClick={downloadQR}
          className="flex-1 h-8 rounded-lg hover:bg-gray-100 bg-gray-50 border border-gray-200/50 flex items-center justify-center gap-1.5 text-[10px] font-sans font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 cursor-pointer transition-colors"
          title="Download PNG image"
        >
          <Download className="w-3 h-3" />
          <span>Save</span>
        </button>

        <button
          onClick={printSingleQR}
          className="w-8 h-8 rounded-lg hover:bg-gray-100 bg-gray-50 border border-gray-200/50 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-100 cursor-pointer transition-colors"
          title="Print Single QR Card"
        >
          <Printer className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
