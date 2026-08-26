'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { QrCode, CheckCircle2, ShieldCheck, X, Sparkles, Copy, Check } from 'lucide-react';
import { generateLankaQRPayload } from '@/utils/lankaqr';

interface LankaQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  tableNumber: string;
  sessionId: string;
  guestToken?: string;
  onPaymentSuccess?: () => void;
}

export default function LankaQRModal({
  isOpen,
  onClose,
  amount,
  tableNumber,
  sessionId,
  onPaymentSuccess,
}: LankaQRModalProps) {
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes timer
  const [isCopied, setIsCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);

  const orderRef = `LANKAQR-T${tableNumber}-${sessionId.slice(0, 6)}`;
  const qrString = generateLankaQRPayload({
    amount,
    orderId: orderRef,
    merchantName: 'DineAI Restaurant',
    merchantCity: 'Colombo',
  });

  // Countdown timer
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(qrString);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSimulateQRScan = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setIsPaidSuccess(true);
      setTimeout(() => {
        if (onPaymentSuccess) onPaymentSuccess();
        onClose();
      }, 1800);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div
        className="relative w-full max-w-sm rounded-3xl p-6 text-white overflow-hidden shadow-2xl animate-scale-up"
        style={{
          background: 'linear-gradient(145deg, rgba(20, 24, 33, 0.95), rgba(11, 13, 18, 0.98))',
          border: '1px solid rgba(255, 90, 38, 0.25)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.8), 0 0 30px rgba(255,90,38,0.15)',
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/20 transition-all cursor-pointer"
        >
          <X size={16} />
        </button>

        {/* Success Overlay */}
        {isPaidSuccess ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-scale-up">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40 animate-bounce">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-xl font-bold font-syne text-white tracking-tight">LANKAQR Paid!</h3>
            <p className="text-xs text-white/60 font-sans max-w-[220px]">
              Payment of <span className="text-emerald-400 font-semibold">Rs. {amount.toFixed(2)}</span> has been confirmed.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center space-y-4">
            {/* Header Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5A26]/15 border border-[#FF5A26]/30 text-[#FF5A26] text-[10px] font-bold uppercase tracking-wider font-syne">
              <Sparkles size={12} /> Dynamic LANKAQR Code
            </div>

            {/* Title & Amount */}
            <div>
              <p className="text-xs font-sans text-white/60 font-medium">Table {tableNumber} • Express Checkout</p>
              <h2 className="text-2xl font-bold font-syne text-white tracking-tight mt-0.5">
                Rs. {amount.toFixed(2)}
              </h2>
            </div>

            {/* QR Code Container */}
            <div className="relative p-4 bg-white rounded-2xl shadow-inner border border-white/20 flex flex-col items-center justify-center">
              <QRCodeCanvas
                id="lankaqr-canvas"
                value={qrString}
                size={180}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="H"
                includeMargin={false}
              />
              <div className="mt-2 flex items-center gap-1 text-[9px] text-black/60 font-bold uppercase tracking-wider font-mono">
                <ShieldCheck size={12} className="text-emerald-600" /> EMVCo Sri Lanka Compliant
              </div>
            </div>

            {/* Expiry Timer & Ref */}
            <div className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-sans">
              <span className="text-white/50 text-[10px] uppercase tracking-wider">Valid for</span>
              <span className="font-mono font-bold text-[#FF5A26] text-sm">{formattedTime}</span>
            </div>

            {/* Action Buttons */}
            <div className="w-full space-y-2 pt-1">
              <button
                onClick={handleSimulateQRScan}
                disabled={isProcessing}
                className="w-full py-3 rounded-2xl bg-[#FF5A26] text-white font-syne font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#FF5A26]/30 hover:bg-[#FF5A26]/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isProcessing ? (
                  <span className="animate-pulse">Confirming QR Payment...</span>
                ) : (
                  <>
                    <QrCode size={16} /> Scan & Pay via Banking App
                  </>
                )}
              </button>

              <button
                onClick={handleCopyPayload}
                className="w-full py-2.5 rounded-xl bg-white/5 text-white/70 hover:text-white hover:bg-white/10 text-[10px] font-mono tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isCopied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                {isCopied ? 'LANKAQR Payload Copied' : 'Copy Payload String'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
