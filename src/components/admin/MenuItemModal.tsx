'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';
import { MenuItem } from './MenuItemCard';

interface MenuItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Omit<MenuItem, 'id'> & { id?: string }) => void;
  item: MenuItem | null;
}

export default function MenuItemModal({
  isOpen,
  onClose,
  onSave,
  item,
}: MenuItemModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [category, setCategory] = useState<MenuItem['category']>('Mains');
  const [image, setImage] = useState('');
  const [available, setAvailable] = useState(true);
  const [popular, setPopular] = useState(false);
  const [time, setTime] = useState('15 min');
  const [imageType, setImageType] = useState<'upload' | 'url'>('upload');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state when modal opens or item changes
  useEffect(() => {
    if (item) {
      setName(item.name);
      setDescription(item.description);
      setPrice(item.price);
      setCategory(item.category);
      setImage(item.image || '');
      setAvailable(item.available);
      setPopular(item.popular || false);
      setTime(item.time || '15 min');
      setImageType(item.image && !item.image.startsWith('data:') ? 'url' : 'upload');
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setCategory('Mains');
      setImage('');
      setAvailable(true);
      setPopular(false);
      setTime('15 min');
      setImageType('upload');
    }
  }, [item, isOpen]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!isOpen || !mounted) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadAreaClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || price === '') return;

    onSave({
      id: item?.id,
      name,
      description,
      price: Number(price),
      category,
      image,
      available,
      popular,
      time,
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in" onClick={onClose}>
      <div 
        className="bg-[#0C0D10]/95 border border-white/10 rounded-3xl w-full max-w-xl shadow-[0_30px_60px_rgba(0,0,0,0.8)] overflow-hidden relative animate-scale-up flex flex-col max-h-[85vh] font-sans text-white"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-sans font-bold text-sm text-white uppercase tracking-wider">
            {item ? 'Edit Menu Item' : 'Add New Menu Item'}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/15 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer transition-all active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-none">
          
          {/* Image Selection Area */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold tracking-widest text-[#FF5A26]/90 uppercase block mb-1">
              Item Image
            </label>

            {/* Toggle Image Source Type */}
            <div className="flex bg-white/5 p-1 rounded-xl w-fit border border-white/5">
              <button
                type="button"
                onClick={() => {
                  setImageType('upload');
                  setImage('');
                }}
                className={`px-4 py-1.5 rounded-lg text-[9px] font-sans font-bold uppercase tracking-wider transition-all cursor-pointer select-none ${
                  imageType === 'upload'
                    ? 'bg-gradient-to-r from-[#FF5A26] to-[#FF7730] text-white shadow-[0_2px_10px_rgba(255,90,38,0.3)]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => {
                  setImageType('url');
                  setImage('');
                }}
                className={`px-4 py-1.5 rounded-lg text-[9px] font-sans font-bold uppercase tracking-wider transition-all cursor-pointer select-none ${
                  imageType === 'url'
                    ? 'bg-gradient-to-r from-[#FF5A26] to-[#FF7730] text-white shadow-[0_2px_10px_rgba(255,90,38,0.3)]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Image URL
              </button>
            </div>

            {imageType === 'upload' ? (
              <div
                onClick={handleUploadAreaClick}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all duration-250 min-h-[145px] relative overflow-hidden group
                  ${image 
                    ? 'border-emerald-500/35 bg-emerald-500/[0.02]' 
                    : 'border-white/10 hover:border-[#FF5A26]/40 hover:bg-[#FF5A26]/[0.02]'
                  }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />

                {image ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image}
                      alt="Preview"
                      className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-gray-950 text-[9px] font-sans font-extrabold uppercase tracking-widest px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 active:scale-95 transition-all">
                        <Upload className="w-3.5 h-3.5" />
                        Replace Image
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-1.5 select-none">
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mx-auto border border-white/10 group-hover:border-[#FF5A26]/20 group-hover:bg-[#FF5A26]/10 text-neutral-400 group-hover:text-[#FF5A26] transition-all">
                      <Upload className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-neutral-200 group-hover:text-white transition-colors">
                      Click to upload image file
                    </p>
                    <p className="text-[9px] text-neutral-500 font-sans">
                      PNG, JPG or WEBP up to 2MB
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <LinkIcon className="h-3.5 w-3.5 text-neutral-500" />
                  </span>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or any static image link"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    className="pl-10 bg-[#12141C]/80 border border-white/5 hover:border-white/15 focus:border-[#FF5A26] rounded-xl px-4 h-11 text-xs text-white placeholder-neutral-500 focus:outline-none focus:shadow-[0_0_15px_rgba(255,90,38,0.15)] transition-all font-sans w-full"
                  />
                </div>
                {image && (
                  <div className="h-32 border border-white/5 rounded-2xl overflow-hidden bg-neutral-900/10 flex items-center justify-center relative shadow-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image}
                      alt="URL Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '';
                        alert('Failed to load image from URL. Please check the address.');
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Item Name */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold tracking-widest text-[#FF5A26]/90 uppercase block mb-1">
              Item Name
            </label>
            <input
              type="text"
              placeholder="e.g. Spicy Chicken Burger"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="bg-[#12141C]/80 border border-white/5 hover:border-white/15 focus:border-[#FF5A26] rounded-xl px-4 h-11 text-xs text-white placeholder-neutral-500 focus:outline-none focus:shadow-[0_0_15px_rgba(255,90,38,0.15)] transition-all font-sans w-full"
            />
          </div>

          {/* Three Columns: Price, Category & Prep Time */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold tracking-widest text-[#FF5A26]/90 uppercase block mb-1">
                Price (LKR)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-xs font-bold text-neutral-500 select-none">
                  Rs.
                </span>
                <input
                  type="number"
                  placeholder="1250"
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  required
                  min="0"
                  className="pl-11 bg-[#12141C]/80 border border-white/5 hover:border-white/15 focus:border-[#FF5A26] rounded-xl px-4 h-11 text-xs text-white placeholder-neutral-500 focus:outline-none focus:shadow-[0_0_15px_rgba(255,90,38,0.15)] transition-all font-sans w-full"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold tracking-widest text-[#FF5A26]/90 uppercase block mb-1">
                Category
              </label>
              <div className="relative">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MenuItem['category'])}
                  className="bg-[#12141C]/80 border border-white/5 hover:border-white/15 focus:border-[#FF5A26] rounded-xl px-4 h-11 text-xs text-white focus:outline-none focus:shadow-[0_0_15px_rgba(255,90,38,0.15)] transition-all font-sans w-full appearance-none cursor-pointer pr-10"
                >
                  <option value="Starters">Starters</option>
                  <option value="Mains">Mains</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Desserts">Desserts</option>
                </select>
                <span className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-neutral-500">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold tracking-widest text-[#FF5A26]/90 uppercase block mb-1">
                Prep Time
              </label>
              <input
                type="text"
                placeholder="e.g. 15 min"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className="bg-[#12141C]/80 border border-white/5 hover:border-white/15 focus:border-[#FF5A26] rounded-xl px-4 h-11 text-xs text-white placeholder-neutral-500 focus:outline-none focus:shadow-[0_0_15px_rgba(255,90,38,0.15)] transition-all font-sans w-full"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold tracking-widest text-[#FF5A26]/90 uppercase block mb-1">
              Description
            </label>
            <textarea
              placeholder="Provide a delicious description of the ingredients, spice levels, or allergens..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="bg-[#12141C]/80 border border-white/5 hover:border-white/15 focus:border-[#FF5A26] rounded-xl p-4 text-xs text-white placeholder-neutral-500 focus:outline-none focus:shadow-[0_0_15px_rgba(255,90,38,0.15)] transition-all font-sans w-full resize-none"
            />
          </div>

          {/* Availability Switch */}
          <div className="flex items-center justify-between bg-[#12141C]/50 border border-white/5 rounded-2xl p-4.5">
            <div className="space-y-0.5">
              <span className="text-[11px] font-sans font-bold uppercase tracking-wide text-neutral-200">
                Item Availability
              </span>
              <p className="text-[10px] text-neutral-400 font-sans">
                Set item as instantly orderable or hide from self-order menu portals.
              </p>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={available}
                onChange={() => setAvailable(!available)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-white/5 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-neutral-500 after:border-none after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:bg-white peer-checked:bg-gradient-to-r peer-checked:from-emerald-500 peer-checked:to-teal-500" />
            </label>
          </div>

          {/* Popular Switch */}
          <div className="flex items-center justify-between bg-[#12141C]/50 border border-white/5 rounded-2xl p-4.5">
            <div className="space-y-0.5">
              <span className="text-[11px] font-sans font-bold uppercase tracking-wide text-neutral-200">
                Popular Item
              </span>
              <p className="text-[10px] text-neutral-400 font-sans">
                Feature this item prominently in the "Popular" section of the menu.
              </p>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={popular}
                onChange={() => setPopular(!popular)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-white/5 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-neutral-500 after:border-none after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:bg-white peer-checked:bg-gradient-to-r peer-checked:from-amber-500 peer-checked:to-orange-500" />
            </label>
          </div>

        </form>

        {/* Modal Actions Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#0C0D10]/50 flex items-center justify-end gap-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-11 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/15 text-xs font-bold uppercase tracking-wider text-neutral-350 hover:text-white cursor-pointer transition-all active:scale-[0.98] select-none"
          >
            Cancel
          </button>
          
          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 h-11 rounded-xl bg-gradient-to-r from-[#FF5A26] to-[#FF7730] hover:from-[#FF6C3D] hover:to-[#FF884D] text-white text-xs font-bold uppercase tracking-wider shadow-[0_4px_20px_rgba(255,90,38,0.25)] hover:shadow-[0_6px_25px_rgba(255,90,38,0.45)] cursor-pointer transition-all active:scale-[0.98] select-none border border-transparent"
          >
            Save Item
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
}
