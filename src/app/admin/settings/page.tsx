'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Save, Upload, Sparkles, Smartphone, Eye, ArrowRight, Check, CheckCircle2, AlertTriangle, X, Sliders, Loader2 } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';

// Preset Brand Colors (Hex values)
const BRAND_PRESETS = [
  { name: 'KFC Red', hex: '#a51e24ff' },
  { name: 'Starbucks Green', hex: '#00704A' },
  { name: "McDonald's Yellow", hex: '#FFC72C' },
  { name: 'Royal Blue', hex: '#00539C' },
  { name: 'Default Orange', hex: '#B83A1B' },
  { name: 'Hot Pink', hex: '#E0115F' },
];

// ── Toast Types ────────────────────────────────────────────────────────────────
type ToastType = 'success' | 'error' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

// ── In-app Toast Component ─────────────────────────────────────────────────────
function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const styles = {
    success: {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />,
      border: 'border-emerald-200/60 dark:border-emerald-900/40',
    },
    error: {
      icon: <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />,
      border: 'border-rose-200/60 dark:border-rose-900/40',
    },
    warning: {
      icon: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />,
      border: 'border-amber-200/60 dark:border-amber-900/40',
    },
  }[toast.type];

  return (
    <div
      className={`flex items-start gap-3 bg-white dark:bg-neutral-900 border ${styles.border} rounded-2xl px-4 py-3.5 shadow-lg shadow-black/5 dark:shadow-black/20 min-w-[280px] max-w-[360px] animate-fade-in`}
      style={{ animation: 'slideInRight 0.2s ease-out' }}
    >
      {styles.icon}
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-bold text-gray-900 dark:text-white leading-tight">{toast.title}</p>
        <p className="text-[11px] text-gray-500 dark:text-neutral-500 mt-0.5 leading-snug">{toast.message}</p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="p-0.5 rounded-md hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400 hover:text-gray-600 dark:hover:text-neutral-300 transition-colors cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── Toast Container ─────────────────────────────────────────────────────────────
function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 items-end">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────────
export default function BrandSettingsPage() {
  const [restaurantName, setRestaurantName] = useState('DineAI Bistro');
  const [selectedColor, setSelectedColor] = useState('#B83A1B');
  const [logo, setLogo] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // ── KDS settings state ──────────────────────────────────────────────────────
  const [enableKdsAlerts, setEnableKdsAlerts] = useState(true);
  const [isUpdatingKds, setIsUpdatingKds] = useState(false);
  const [isLoadingKds, setIsLoadingKds] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Toast Helpers ──────────────────────────────────────────────────────────
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: ToastType, title: string, message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev.slice(-2), { id, type, title, message }]);
  }, []);

  // ── CSS Variable Helper ─────────────────────────────────────────────────────
  const hexToHSL = (hex: string) => {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;

    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      let d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
  };

  // ── Load persisted settings on mount ───────────────────────────────────────
  useEffect(() => {
    const savedName = localStorage.getItem('dineai_brand_name');
    const savedColor = localStorage.getItem('dineai_brand_color');
    const savedLogo = localStorage.getItem('dineai_brand_logo');

    if (savedName) setRestaurantName(savedName);
    if (savedColor) {
      setSelectedColor(savedColor);
      document.documentElement.style.setProperty('--primary', hexToHSL(savedColor));
    }
    if (savedLogo) setLogo(savedLogo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load KDS settings from Supabase on mount ──────────────────────────────
  useEffect(() => {
    const fetchKdsSetting = async () => {
      try {
        setIsLoadingKds(true);
        const { data, error } = await supabase
          .from('restaurant_settings')
          .select('enable_kds_alerts')
          .eq('id', 1)
          .single();

        if (error) {
          console.warn('Could not fetch restaurant settings, using default:', error.message);
        } else if (data) {
          setEnableKdsAlerts(data.enable_kds_alerts);
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setIsLoadingKds(false);
      }
    };

    fetchKdsSetting();
  }, []);

  // ── Toggle KDS alerts preference handler ──────────────────────────────────
  const handleToggleKdsAlerts = async () => {
    if (isUpdatingKds) return;
    setIsUpdatingKds(true);
    const nextValue = !enableKdsAlerts;

    try {
      const { error } = await supabase
        .from('restaurant_settings')
        .update({ enable_kds_alerts: nextValue })
        .eq('id', 1);

      if (error) throw error;

      setEnableKdsAlerts(nextValue);
      showToast('success', 'Rules Updated', `KDS waiter assistance alerts have been ${nextValue ? 'enabled' : 'disabled'}.`);
    } catch (err: any) {
      console.error('Failed to update KDS settings:', err);
      showToast('error', 'Update Failed', err.message || 'Could not update KDS notification preferences.');
    } finally {
      setIsUpdatingKds(false);
    }
  };

  // ── Real-time color preview ────────────────────────────────────────────────
  const handleColorChange = (colorHex: string) => {
    setSelectedColor(colorHex);
    try {
      document.documentElement.style.setProperty('--primary', hexToHSL(colorHex));
    } catch (err) {
      console.error('Failed to set CSS theme variable:', err);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerLogoSelect = () => {
    fileInputRef.current?.click();
  };

  // ── Save handler ───────────────────────────────────────────────────────────
  const handleSave = () => {
    try {
      localStorage.setItem('dineai_brand_name', restaurantName);
      localStorage.setItem('dineai_brand_color', selectedColor);
      if (logo) {
        localStorage.setItem('dineai_brand_logo', logo);
      } else {
        localStorage.removeItem('dineai_brand_logo');
      }
      // Ensure CSS variable is also re-applied on save
      document.documentElement.style.setProperty('--primary', hexToHSL(selectedColor));
      showToast('success', 'Settings Saved', 'Brand name and theme color have been applied globally.');
    } catch {
      showToast('error', 'Save Failed', 'Could not persist brand settings. Please try again.');
    }
  };

  // ── Reset handler ──────────────────────────────────────────────────────────
  const handleConfirmReset = () => {
    localStorage.removeItem('dineai_brand_name');
    localStorage.removeItem('dineai_brand_color');
    localStorage.removeItem('dineai_brand_logo');

    setRestaurantName('DineAI Bistro');
    setSelectedColor('#B83A1B');
    setLogo(null);

    try {
      document.documentElement.style.setProperty('--primary', hexToHSL('#B83A1B'));
    } catch (err) {
      console.error('Failed to reset CSS variable:', err);
    }

    setShowResetConfirm(false);
    showToast('warning', 'Settings Reset', 'Brand settings restored to factory defaults.');
  };

  return (
    <div className="space-y-3 pb-6 font-sans">

      {/* Slide-in animation keyframe */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(16px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}} />

      {/* ── Toast Notifications ─────────────────────────────────────────────── */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 dark:border-neutral-900 pb-2">
        <div className="space-y-0.5">
          <h2 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">
            Brand &amp; Theme Settings
          </h2>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500">
            Customize the restaurant white-label brand name, upload logos, and dynamically update the system theme color.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowResetConfirm(true)}
            className="h-8 px-3 rounded-xl border border-gray-200/80 dark:border-neutral-800 hover:bg-gray-50 dark:hover:bg-neutral-900 text-[10px] font-bold text-gray-500 hover:text-gray-800 dark:hover:text-white transition-all cursor-pointer select-none"
          >
            Reset Defaults
          </button>

          <button
            onClick={handleSave}
            className="h-8 px-3 rounded-xl bg-gray-950 dark:bg-neutral-800 hover:bg-gray-800 dark:hover:bg-neutral-700 text-white text-[10px] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* ── 2-Column Grid ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

        {/* Controls Column */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-neutral-900/20 border border-slate-100 dark:border-neutral-800/60 rounded-2xl p-5 space-y-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-neutral-800/60">
              <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
              </div>
              <h3 className="text-slate-500 font-medium tracking-wide text-xs">
                Brand Identity
              </h3>
            </div>

            {/* Restaurant Name Input */}
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em] block">
                Restaurant Name
              </label>
              <input
                type="text"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="e.g. DineAI Bistro"
                className="bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 rounded-xl px-4 h-10 text-[12px] text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-600 transition-colors w-full"
              />
            </div>

            {/* Brand Color Picker UI */}
            <div className="space-y-2">
              <label className="text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em] block">
                Brand Color Theme
              </label>

              <div className="flex flex-wrap items-center gap-3">
                {BRAND_PRESETS.map((color) => {
                  const isActive = selectedColor.toLowerCase() === color.hex.toLowerCase();
                  return (
                    <button
                      key={color.name}
                      onClick={() => handleColorChange(color.hex)}
                      style={{ backgroundColor: color.hex }}
                      className={`w-9 h-9 rounded-full cursor-pointer relative shadow-sm border hover:scale-105 transition-all duration-200
                        ${isActive
                          ? 'border-gray-900 dark:border-white ring-2 ring-black/10 dark:ring-white/10 scale-105'
                          : 'border-transparent'
                        }`}
                      title={color.name}
                    >
                      {isActive && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white stroke-[3]  drop-shadow-md" />
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* Custom Color Picker */}
                <div className="flex items-center gap-2 border border-gray-200/80 dark:border-neutral-800 pl-3 pr-2.5 h-9 rounded-xl bg-gray-50/50 dark:bg-neutral-900/40 shrink-0">
                  <span className="text-[9px] font-bold text-gray-400 dark:text-neutral-600 select-none uppercase tracking-wider">Custom</span>
                  <div className="relative w-5 h-5 rounded-md overflow-hidden border border-gray-300/50 dark:border-neutral-700">
                    <input
                      type="color"
                      value={selectedColor}
                      onChange={(e) => handleColorChange(e.target.value)}
                      className="absolute inset-0 w-10 h-10 -translate-x-2 -translate-y-2 cursor-pointer border-0 p-0"
                    />
                  </div>
                </div>

                {/* Currently selected hex indicator */}
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-3.5 h-3.5 rounded-full border border-gray-200/50 dark:border-neutral-800 shrink-0"
                    style={{ backgroundColor: selectedColor }}
                  />
                  <span className="text-[10px] font-mono font-bold text-gray-400 dark:text-neutral-600 uppercase select-none">
                    {selectedColor}
                  </span>
                </div>
              </div>
            </div>

            {/* Logo Upload dropzone */}
            <div className="space-y-2">
              <label className="text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em] block">
                Brand Logo
              </label>

              <div
                onClick={triggerLogoSelect}
                className={`border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors duration-200 min-h-[120px] relative overflow-hidden group
                  ${logo
                    ? 'border-emerald-400/30 bg-emerald-50/5 dark:bg-emerald-950/5 hover:bg-slate-50 dark:hover:bg-neutral-900/30'
                    : 'border-gray-200/80 hover:border-gray-400/60 dark:border-neutral-800 dark:hover:border-neutral-600 hover:bg-slate-50 dark:hover:bg-neutral-900/30'
                  }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleLogoUpload}
                  accept="image/*"
                  className="hidden"
                />

                {logo ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo} alt="Logo Preview" className="h-12 object-contain opacity-90 group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-gray-950 text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5">
                        <Upload className="w-3 h-3" />
                        Replace Logo
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-1.5 select-none">
                    <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center mx-auto border border-gray-200/60 dark:border-neutral-700/60">
                      <Upload className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
                    </div>
                    <p className="text-[11px] font-semibold text-gray-600 dark:text-neutral-400">
                      Click to upload restaurant logo
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-neutral-600">
                      Transparent PNG or SVG preferred
                    </p>
                  </div>
                )}
              </div>

              {logo && (
                <button
                  onClick={() => setLogo(null)}
                  className="text-[9px] font-bold text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 block pl-1 uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>

          {/* Kitchen Notification Rules Card */}
          <div className="bg-white dark:bg-neutral-900/20 border border-slate-100 dark:border-neutral-800/60 rounded-2xl p-5 space-y-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-neutral-800/60">
              <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
                <Sliders className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-555" />
              </div>
              <h3 className="text-slate-500 font-medium tracking-wide text-xs">
                Kitchen Notification Rules
              </h3>
            </div>

            <p className="text-[11px] text-gray-400 dark:text-neutral-500 leading-relaxed font-sans">
              Control system behavior for live floor assistance. Toggle whether 'Call Waiter' alerts should broadcast directly to the kitchen KDS console.
            </p>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[12px] font-bold text-gray-700 dark:text-neutral-300">
                Enable KDS Waiter SOS Alerts
              </span>
              <button
                onClick={handleToggleKdsAlerts}
                disabled={isLoadingKds || isUpdatingKds}
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-all duration-300 select-none outline-none ${enableKdsAlerts ? 'bg-primary' : 'bg-gray-200 dark:bg-neutral-850'
                  } ${isLoadingKds || isUpdatingKds ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all duration-300 flex items-center justify-center ${enableKdsAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                >
                  {isUpdatingKds && (
                    <Loader2 className="w-2.5 h-2.5 text-primary animate-spin" />
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Live Preview Column */}
        <div className="space-y-5">
          <div className="bg-white dark:bg-neutral-900/20 border border-slate-100 dark:border-neutral-800/60 rounded-2xl p-6 space-y-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-neutral-800/60 select-none">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
                  <Eye className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
                </div>
                <h3 className="text-slate-500 font-medium tracking-wide text-xs">
                  Live App Preview
                </h3>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-neutral-600 font-semibold">
                <Smartphone className="w-3 h-3" />
                <span>Mobile Portal</span>
              </div>
            </div>

            {/* Mock Mobile Viewport wrapped in realistic device bezel */}
            <div className="mx-auto max-w-[300px] w-full border-[8px] border-slate-900 rounded-[2.5rem] bg-zinc-50 dark:bg-[#060608] shadow-xl overflow-hidden flex flex-col min-h-[420px] font-sans select-none relative pt-3">
              
              {/* Bezel Notch */}
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-28 h-3.5 bg-slate-900 rounded-b-xl z-20 flex items-center justify-center">
                <div className="w-8 h-1 bg-neutral-800 rounded-full" />
              </div>

              {/* Status Bar */}
              <div className="h-5 bg-zinc-100 dark:bg-zinc-900/80 px-5 flex items-center justify-between text-[7px] font-bold text-gray-400">
                <span>9:41 AM</span>
                <div className="flex items-center gap-0.5">
                  <span className="w-1 h-1 rounded-full bg-gray-400" />
                  <span className="w-2 h-1 rounded-sm bg-gray-400" />
                </div>
              </div>

              {/* Mock Navbar */}
              <header className="px-4 py-3 bg-white dark:bg-zinc-900 border-b border-zinc-200/50 dark:border-zinc-800/50 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt="Logo" className="h-4 object-contain" />
                  ) : (
                    <div className="w-4 h-4 rounded bg-primary flex items-center justify-center text-[8px] font-black text-white">D</div>
                  )}
                  <span className="text-[10px] font-black text-gray-900 dark:text-white tracking-tight truncate max-w-[120px]">
                    {restaurantName}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[7px] font-bold uppercase tracking-wider">
                  Table 04
                </span>
              </header>

              {/* Mock Content */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">

                {/* Category pills */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <span className="px-2.5 py-1 bg-primary text-white text-[7px] font-bold uppercase rounded-full shrink-0">Mains</span>
                  <span className="px-2.5 py-1 bg-white dark:bg-zinc-900 text-gray-400 border border-zinc-200/50 dark:border-zinc-800/50 text-[7px] font-bold uppercase rounded-full shrink-0">Starters</span>
                  <span className="px-2.5 py-1 bg-white dark:bg-zinc-900 text-gray-400 border border-zinc-200/50 dark:border-zinc-800/50 text-[7px] font-bold uppercase rounded-full shrink-0">Beverages</span>
                </div>

                {/* Mock Card */}
                <div className="bg-white dark:bg-zinc-900 rounded-xl p-3 border border-zinc-200/30 dark:border-zinc-800/60 shadow-sm flex flex-col gap-2">
                  <div className="h-20 bg-zinc-100 dark:bg-zinc-800 rounded-lg relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80"
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-2 px-1.5 py-0.5 bg-primary/90 text-white text-[6px] font-black uppercase tracking-wider rounded">
                      ★ Popular
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex justify-between items-start gap-1">
                      <span className="font-black text-[9px] text-gray-900 dark:text-white leading-tight">Truffle Butter Burger</span>
                      <span className="text-primary font-black text-[9px] whitespace-nowrap">Rs. 1,450</span>
                    </div>
                    <p className="text-[7px] text-gray-400 dark:text-neutral-500 leading-relaxed line-clamp-2">
                      Aged beef patty, black truffle butter, caramelized onions, and gruyère cheese.
                    </p>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <button className="h-6 px-2.5 bg-primary text-white text-[7px] font-bold uppercase rounded-full flex items-center gap-1 shadow-sm cursor-pointer">
                      <span>Add to Cart</span>
                      <ArrowRight className="w-2 h-2" />
                    </button>
                  </div>
                </div>

                {/* Action row */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-200/30 dark:border-zinc-800/40">
                  <button className="flex-1 h-6 text-[7px] font-bold uppercase border border-primary text-primary bg-transparent rounded-md">
                    Secondary
                  </button>
                  <button className="flex-1 h-6 text-[7px] font-bold uppercase bg-primary text-white rounded-md">
                    Primary
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>

      </div>

      {/* ── Reset Confirm Modal ────────────────────────────────────────────── */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
              </div>
              <div>
                <h3 className="font-sans font-black text-[13px] text-gray-900 dark:text-white tracking-tight">
                  Reset Brand Settings?
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-neutral-500 leading-relaxed mt-1">
                  This will restore the default name, color, and clear your logo. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="h-9 px-4 rounded-xl border border-gray-200/80 dark:border-neutral-800 text-[11px] font-bold text-gray-500 hover:text-gray-800 hover:bg-gray-50 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer transition-all select-none"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmReset}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer transition-all select-none"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
