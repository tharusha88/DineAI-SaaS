'use client';

import React, { useState, useEffect, useRef } from 'react';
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
      setImageType(item.image && !item.image.startsWith('data:') ? 'url' : 'upload');
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setCategory('Mains');
      setImage('');
      setAvailable(true);
      setPopular(false);
      setImageType('upload');
    }
  }, [item, isOpen]);

  if (!isOpen) return null;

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
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white dark:bg-[#0A0A0C] border border-gray-200 dark:border-neutral-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden relative animate-scale-up flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-gray-100 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-syne font-black text-lg text-gray-900 dark:text-white uppercase tracking-wider">
            {item ? 'Edit Menu Item' : 'Add New Menu Item'}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-55 dark:bg-neutral-900 hover:bg-gray-100 dark:hover:bg-neutral-850 flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-none">
          
          {/* Image Selection Area */}
          <div className="space-y-2">
            <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
              Item Image
            </label>

            {/* Toggle Image Source Type */}
            <div className="flex bg-gray-100 dark:bg-neutral-900/60 p-0.5 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => {
                  setImageType('upload');
                  setImage('');
                }}
                className={`px-3 py-1 rounded-md text-[10px] font-sans font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  imageType === 'upload'
                    ? 'bg-white dark:bg-neutral-800 text-gray-950 dark:text-white shadow-sm'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-neutral-350'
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
                className={`px-3 py-1 rounded-md text-[10px] font-sans font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  imageType === 'url'
                    ? 'bg-white dark:bg-neutral-800 text-gray-950 dark:text-white shadow-sm'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-neutral-350'
                }`}
              >
                Image URL
              </button>
            </div>

            {imageType === 'upload' ? (
              <div
                onClick={handleUploadAreaClick}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-200 min-h-[140px] relative overflow-hidden group
                  ${image 
                    ? 'border-emerald-500/30 bg-emerald-500/[0.02]' 
                    : 'border-gray-200 hover:border-primary/50 dark:border-neutral-800 dark:hover:border-primary/50 hover:bg-gray-50/50 dark:hover:bg-neutral-900/10'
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
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-gray-950 text-[10px] font-sans font-black uppercase tracking-wider px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        Replace Image
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-center space-y-1 select-none">
                    <div className="w-10 h-10 rounded-full bg-gray-50 dark:bg-neutral-900 flex items-center justify-center mx-auto border border-gray-100 dark:border-neutral-800">
                      <Upload className="w-4 h-4 text-gray-400 dark:text-neutral-500" />
                    </div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-neutral-300">
                      Click to upload image file
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-neutral-500 font-sans">
                      PNG, JPG or WEBP up to 2MB
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <LinkIcon className="h-3.5 w-3.5 text-gray-400 dark:text-neutral-500" />
                  </span>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or any static image link"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    className="pl-9 bg-gray-50 border border-gray-200 dark:bg-neutral-900/40 dark:border-neutral-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full"
                  />
                </div>
                {image && (
                  <div className="h-32 border border-gray-150 dark:border-neutral-800 rounded-2xl overflow-hidden bg-neutral-900/10 flex items-center justify-center relative">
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
          <div className="space-y-1.5">
            <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
              Item Name
            </label>
            <input
              type="text"
              placeholder="e.g. Spicy Chicken Burger"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="bg-gray-50 border border-gray-200 dark:bg-neutral-900/40 dark:border-neutral-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full"
            />
          </div>

          {/* Two Columns: Price & Category */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                Price (LKR)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-xs font-bold text-gray-400 select-none">
                  Rs.
                </span>
                <input
                  type="number"
                  placeholder="1250"
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  required
                  min="0"
                  className="pl-11 bg-gray-50 border border-gray-200 dark:bg-neutral-900/40 dark:border-neutral-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MenuItem['category'])}
                className="bg-gray-50 border border-gray-200 dark:bg-neutral-900/40 dark:border-neutral-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-primary/50 transition-colors font-sans w-full appearance-none cursor-pointer"
              >
                <option value="Starters">Starters</option>
                <option value="Mains">Mains</option>
                <option value="Beverages">Beverages</option>
                <option value="Desserts">Desserts</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
              Description
            </label>
            <textarea
              placeholder="Provide a delicious description of the ingredients, spice levels, or allergens..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="bg-gray-50 border border-gray-200 dark:bg-neutral-900/40 dark:border-neutral-800 rounded-xl p-4 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full resize-none"
            />
          </div>

          {/* Availability Switch */}
          <div className="flex items-center justify-between bg-gray-50 dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/80 rounded-2xl p-4.5">
            <div className="space-y-0.5">
              <span className="text-[11px] font-syne font-bold uppercase tracking-wide text-gray-900 dark:text-white">
                Item Availability
              </span>
              <p className="text-[10px] text-gray-400 dark:text-neutral-500 font-sans">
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
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none dark:bg-neutral-850 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-emerald-500" />
            </label>
          </div>

          {/* Popular Switch */}
          <div className="flex items-center justify-between bg-gray-50 dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/80 rounded-2xl p-4.5">
            <div className="space-y-0.5">
              <span className="text-[11px] font-syne font-bold uppercase tracking-wide text-gray-900 dark:text-white">
                Popular Item
              </span>
              <p className="text-[10px] text-gray-400 dark:text-neutral-500 font-sans">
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
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none dark:bg-neutral-850 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-amber-500" />
            </label>
          </div>

        </form>

        {/* Modal Actions Footer */}
        <div className="px-6 py-4 border-t border-gray-150 dark:border-neutral-850 bg-gray-50/50 dark:bg-neutral-900/20 flex items-center justify-end gap-3.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-11 rounded-xl hover:bg-gray-100 dark:hover:bg-neutral-800 border border-gray-200/50 dark:border-neutral-800 text-xs font-extrabold uppercase tracking-wider text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer transition-all active:scale-[0.98] select-none"
          >
            Cancel
          </button>
          
          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 h-11 rounded-xl bg-primary hover:bg-[#FF6611] text-white text-xs font-extrabold uppercase tracking-wider shadow-md shadow-primary/20 cursor-pointer transition-all active:scale-[0.98] select-none"
          >
            Save Item
          </button>
        </div>

      </div>
    </div>
  );
}
