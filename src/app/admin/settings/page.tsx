'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Save, Upload, Sparkles, Smartphone, Eye, ArrowRight, Check } from 'lucide-react';

// Preset Brand Colors (Hex values)
const BRAND_PRESETS = [
  { name: 'KFC Red', hex: '#D61A22' },
  { name: 'Starbucks Green', hex: '#00704A' },
  { name: 'McDonald\'s Yellow', hex: '#FFC72C' },
  { name: 'Royal Blue', hex: '#00539C' },
  { name: 'Default Orange', hex: '#B83A1B' },
  { name: 'Hot Pink', hex: '#E0115F' },
];

export default function BrandSettingsPage() {
  const [restaurantName, setRestaurantName] = useState('DineAI Bistro');
  const [selectedColor, setSelectedColor] = useState('#B83A1B');
  const [logo, setLogo] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper: Hex color to CSS HSL values string (e.g. '12 74% 41%')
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

    h = Math.round(h * 360);
    s = Math.round(s * 100);
    l = Math.round(l * 100);

    return `${h} ${s}% ${l}%`;
  };

  // Load persisted settings on mount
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
  }, []);

  // Update primary color globally in real-time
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

  const handleSave = () => {
    localStorage.setItem('dineai_brand_name', restaurantName);
    localStorage.setItem('dineai_brand_color', selectedColor);
    if (logo) {
      localStorage.setItem('dineai_brand_logo', logo);
    } else {
      localStorage.removeItem('dineai_brand_logo');
    }
    alert('Brand settings and global theme colors saved successfully!');
  };

  const handleResetClick = () => {
    setShowResetConfirm(true);
  };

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
    alert('Brand settings reset to defaults successfully!');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-gray-800 pb-5">
        <div className="space-y-0.5">
          <h2 className="text-2xl font-syne font-extrabold text-gray-900 dark:text-white tracking-tight">
            Brand & Theme Settings
          </h2>
          <p className="text-xs text-gray-400 dark:text-neutral-500 font-sans">
            Customize the restaurant white-label brand name, upload logos, and dynamically update the system theme color.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleResetClick}
            className="h-11 px-5 rounded-xl border border-gray-200 dark:border-neutral-800 hover:bg-gray-50 dark:hover:bg-neutral-900 text-xs font-extrabold uppercase tracking-wider text-gray-550 hover:text-gray-900 dark:hover:text-white transition-all cursor-pointer select-none"
          >
            Reset Defaults
          </button>
          
          <button
            onClick={handleSave}
            className="h-11 px-5.5 rounded-xl bg-primary hover:bg-[#FF6611] text-white text-xs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/20 cursor-pointer select-none"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Controls Column */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100 dark:border-neutral-850">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-syne font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">
                Brand Identity
              </h3>
            </div>

            {/* Restaurant Name Input */}
            <div className="space-y-2">
              <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                Restaurant Name
              </label>
              <input
                type="text"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="e.g. DineAI Bistro"
                className="bg-gray-50 border border-gray-200 dark:bg-neutral-900/40 dark:border-neutral-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full"
              />
            </div>

            {/* Brand Color Picker UI */}
            <div className="space-y-3">
              <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                Brand Colors Theme
              </label>

              {/* Preset circles grid */}
              <div className="flex flex-wrap items-center gap-3">
                {BRAND_PRESETS.map((color) => {
                  const isActive = selectedColor.toLowerCase() === color.hex.toLowerCase();
                  return (
                    <button
                      key={color.name}
                      onClick={() => handleColorChange(color.hex)}
                      style={{ backgroundColor: color.hex }}
                      className={`w-9 h-9 rounded-full cursor-pointer relative shadow-sm border hover:scale-105 transition-transform duration-200
                        ${isActive 
                          ? 'border-gray-900 dark:border-white ring-2 ring-primary/20 scale-105' 
                          : 'border-transparent'
                        }`}
                      title={color.name}
                    >
                      {isActive && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <Check className="w-4.5 h-4.5 text-white stroke-[3.5] drop-shadow-md" />
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* Custom Color Input Wrapper */}
                <div className="flex items-center gap-2 border border-gray-200 dark:border-neutral-800 pl-3 pr-2.5 h-10 rounded-xl bg-gray-50/50 dark:bg-neutral-900/40 shrink-0">
                  <span className="text-[10px] font-sans font-bold text-gray-400 select-none">Custom:</span>
                  <div className="relative w-6 h-6 rounded-md overflow-hidden border border-gray-250/50 dark:border-neutral-700">
                    <input
                      type="color"
                      value={selectedColor}
                      onChange={(e) => handleColorChange(e.target.value)}
                      className="absolute inset-0 w-10 h-10 -translate-x-2 -translate-y-2 cursor-pointer border-0 p-0"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Logo Upload dropzone */}
            <div className="space-y-2">
              <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                Brand Logo
              </label>
              
              <div 
                onClick={triggerLogoSelect}
                className={`border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-200 min-h-[130px] relative overflow-hidden group
                  ${logo 
                    ? 'border-emerald-500/20 bg-emerald-500/[0.01]' 
                    : 'border-gray-200 hover:border-primary/50 dark:border-neutral-800 dark:hover:border-primary/50 hover:bg-gray-50/50 dark:hover:bg-neutral-900/10'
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
                    <img
                      src={logo}
                      alt="Logo Preview"
                      className="h-14 object-contain opacity-95 group-hover:scale-102 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-gray-950 text-[10px] font-sans font-black uppercase tracking-wider px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        Replace Logo
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-1 select-none">
                    <div className="w-9 h-9 rounded-full bg-gray-50 dark:bg-neutral-900 flex items-center justify-center mx-auto border border-gray-100 dark:border-neutral-800">
                      <Upload className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
                    </div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-neutral-300">
                      Click to upload restaurant logo
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-neutral-500 font-sans">
                      Transparent PNG or SVG preferred
                    </p>
                  </div>
                )}
              </div>
              
              {logo && (
                <button
                  onClick={() => setLogo(null)}
                  className="text-[9px] font-sans font-bold text-red-500 hover:text-red-600 block pl-1 uppercase tracking-wider cursor-pointer"
                >
                  Remove Logo
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Live Preview Column */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-neutral-850 select-none">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <Eye className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-syne font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">
                  Live App Preview
                </h3>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-gray-400 font-sans font-bold">
                <Smartphone className="w-3.5 h-3.5 text-primary" />
                <span>Mobile Portal Layout</span>
              </div>
            </div>

            {/* Mock Mobile Viewport */}
            <div className="mx-auto max-w-[320px] w-full border border-gray-200 dark:border-neutral-800 rounded-[2.2rem] bg-zinc-50 dark:bg-[#060608] shadow-lg overflow-hidden flex flex-col min-h-[440px] font-sans select-none relative">
              
              {/* Mock Mobile Status Bar */}
              <div className="h-6 bg-zinc-100 dark:bg-zinc-900/80 px-5 flex items-center justify-between text-[8px] font-bold text-gray-400">
                <span>9:41 AM</span>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                  <span className="w-2.5 h-1.5 rounded-sm bg-gray-400" />
                </div>
              </div>

              {/* Mock Navbar */}
              <header className="px-4 py-3 bg-white dark:bg-zinc-900 border-b border-zinc-200/50 dark:border-zinc-800/50 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt="Logo" className="h-4.5 object-contain" />
                  ) : (
                    <div className="w-4 h-4 rounded bg-primary flex items-center justify-center text-[9px] font-black text-white">D</div>
                  )}
                  <span className="text-[10px] font-syne font-black text-gray-900 dark:text-white tracking-tight truncate max-w-[120px]">
                    {restaurantName}
                  </span>
                </div>
                
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[8px] font-bold uppercase tracking-wider">
                  Table 04
                </span>
              </header>

              {/* Mock Banner */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                
                {/* Mock Categories tabs */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <span className="px-3 py-1 bg-primary text-white text-[8px] font-bold uppercase rounded-full shrink-0">
                    Mains
                  </span>
                  <span className="px-3 py-1 bg-white dark:bg-zinc-900 text-gray-400 border border-zinc-200/50 dark:border-zinc-800/50 text-[8px] font-bold uppercase rounded-full shrink-0">
                    Starters
                  </span>
                  <span className="px-3 py-1 bg-white dark:bg-zinc-900 text-gray-400 border border-zinc-200/50 dark:border-zinc-800/50 text-[8px] font-bold uppercase rounded-full shrink-0">
                    Beverages
                  </span>
                </div>

                {/* Mock Card Preview */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3 border border-zinc-200/30 dark:border-zinc-800/60 shadow-sm flex flex-col gap-2.5">
                  
                  {/* Photo area */}
                  <div className="h-24 bg-zinc-100 dark:bg-zinc-800 rounded-xl relative overflow-hidden flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80"
                      alt="Sushi preview"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-primary/20 text-primary text-[7px] font-black uppercase tracking-wider rounded">
                      ★ Popular
                    </span>
                  </div>

                  {/* Body details */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-start gap-1">
                      <span className="font-syne font-black text-[10px] text-gray-900 dark:text-white leading-tight">
                        Truffle Butter Burger
                      </span>
                      <span className="text-primary font-syne font-black text-[9px] whitespace-nowrap">
                        Rs. 1,450
                      </span>
                    </div>
                    <p className="text-[8px] text-gray-400 dark:text-neutral-500 font-sans leading-relaxed line-clamp-2">
                      Aged beef patty, black truffle butter, caramelized onions, and gruyère cheese.
                    </p>
                  </div>

                  {/* Add button (mock primary button) */}
                  <div className="flex items-center justify-end pt-1">
                    <button className="h-6.5 px-3 bg-primary text-white text-[8px] font-bold uppercase rounded-full flex items-center gap-1 shadow-sm shadow-primary/20 cursor-pointer">
                      <span>Add to Cart</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>

                {/* Action buttons preview */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-200/30 dark:border-zinc-800/40">
                  <button className="flex-1 h-7 text-[8px] font-bold uppercase border border-primary text-primary bg-transparent rounded-lg">
                    Secondary Button
                  </button>
                  <button className="flex-1 h-7 text-[8px] font-bold uppercase bg-primary text-white rounded-lg">
                    Primary Action
                  </button>
                </div>

              </div>

            </div>

          </div>
        </div>

      </div>

      {/* Custom Confirm Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#0A0A0C] border border-gray-200 dark:border-neutral-800 rounded-3xl w-full max-w-md shadow-2xl p-6 relative animate-scale-up space-y-4">
            <h3 className="font-syne font-black text-base text-gray-900 dark:text-white uppercase tracking-wider">
              Reset Branding Settings?
            </h3>
            
            <p className="text-xs text-gray-500 dark:text-neutral-450 leading-relaxed font-sans font-medium">
              This will restore the default restaurant name ("DineAI Bistro"), default color theme (Rust Crimson), and clear your custom logo. This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4.5 h-10 rounded-xl hover:bg-gray-100 dark:hover:bg-neutral-800 border border-gray-200 dark:border-neutral-800 text-xs font-extrabold uppercase tracking-wider text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer transition-all active:scale-[0.98] select-none"
              >
                Cancel
              </button>
              
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-5 h-10 rounded-xl bg-red-600 hover:bg-red-750 text-white text-xs font-extrabold uppercase tracking-wider shadow-md shadow-red-650/15 cursor-pointer transition-all active:scale-[0.98] select-none"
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
