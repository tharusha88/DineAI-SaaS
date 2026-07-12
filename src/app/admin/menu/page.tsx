'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Search, SlidersHorizontal, PackageOpen, Loader2 } from 'lucide-react';
import MenuItemCard, { MenuItem } from '@/components/admin/MenuItemCard';
import MenuItemModal from '@/components/admin/MenuItemModal';
import { supabase } from '@/utils/supabase/client';

export default function MenuManagerPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Fetch Menu Items from Supabase
  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      if (data) {
        const mappedItems: MenuItem[] = data.map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          price: Number(item.price),
          category: item.category as MenuItem['category'],
          // Default to true if the available column doesn't exist or is null
          available: item.available ?? true,
          popular: item.popular ?? false,
          image: item.image_url || '',
          time: item.time || '15 min',
        }));
        setItems(mappedItems);
      }
    } catch (err) {
      console.error('Error fetching menu items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuItems();
  }, []);

  // Toggle availability state
  const handleToggleAvailability = async (id: string) => {
    const itemToToggle = items.find((item) => item.id === id);
    if (!itemToToggle) return;

    const newStatus = !itemToToggle.available;

    // Optimistic Update
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, available: newStatus } : item))
    );

    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ available: newStatus })
        .eq('id', id);

      if (error) {
        throw error;
      }
    } catch (err: any) {
      console.error('Error updating availability:', err);
      // Revert Optimistic Update
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, available: !newStatus } : item))
      );
      alert('Failed to update availability: ' + (err.message || err));
    }
  };

  // Trigger modal for editing
  const handleEditItemClick = (item: MenuItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  // Trigger modal for creating new item
  const handleAddItemClick = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  // Delete item action
  const handleDeleteItem = async (id: string) => {
    if (confirm('Are you sure you want to delete this menu item?')) {
      // Optimistic Update
      const originalItems = [...items];
      setItems((prev) => prev.filter((item) => item.id !== id));

      try {
        const { error } = await supabase
          .from('menu_items')
          .delete()
          .eq('id', id);

        if (error) {
          throw error;
        }
      } catch (err: any) {
        console.error('Error deleting menu item:', err);
        setItems(originalItems);
        alert('Failed to delete menu item: ' + (err.message || err));
      }
    }
  };

  // Add/Save Item Callback
  const handleSaveItem = async (itemData: Omit<MenuItem, 'id'> & { id?: string }) => {
    try {
      if (itemData.id) {
        // Edit mode
        const { error } = await supabase
          .from('menu_items')
          .update({
            name: itemData.name,
            description: itemData.description,
            price: itemData.price,
            category: itemData.category,
            image_url: itemData.image || '',
            available: itemData.available,
            popular: itemData.popular,
            time: itemData.time,
          })
          .eq('id', itemData.id);

        if (error) {
          throw error;
        }
      } else {
        // Add mode - generate a random alphanumeric ID matching typical menu item format
        const newId = 'm_' + Math.random().toString(36).substring(2, 9);
        const { error } = await supabase
          .from('menu_items')
          .insert({
            id: newId,
            name: itemData.name,
            description: itemData.description,
            price: itemData.price,
            category: itemData.category,
            image_url: itemData.image || '',
            available: itemData.available,
            popular: itemData.popular || false,
            time: itemData.time || '15 min',
          });

        if (error) {
          throw error;
        }
      }
      
      // Refresh database items
      await fetchMenuItems();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error saving menu item:', err);
      alert('Failed to save menu item: ' + (err.message || err));
    }
  };

  // Filter items based on search query & category selection
  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', 'Starters', 'Mains', 'Beverages', 'Desserts'];

  return (
    <div className="space-y-3 pb-6 font-sans">
      
      {/* Top Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 dark:border-neutral-900 pb-2">
        <div className="space-y-0.5">
          <h2 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">
            Menu Management
          </h2>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500">
            Add, update, or toggle items in your digital menu cards across self-service client portals.
          </p>
        </div>

        <button
          onClick={handleAddItemClick}
          className="h-8 px-3 rounded-xl bg-gray-950 dark:bg-neutral-800 hover:bg-gray-800 dark:hover:bg-neutral-700 text-white text-[10px] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Item</span>
        </button>
      </div>

      {/* Action / Filtering Bar */}
      <div className="bg-white dark:bg-neutral-900/20 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-2 flex flex-col md:flex-row md:items-center justify-between gap-2 shadow-sm">
        
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm w-full">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-3.5 w-3.5 text-gray-400 dark:text-neutral-600" />
          </span>
          <input
            type="text"
            placeholder="Search items by name or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 rounded-xl px-3 h-8 text-[11px] text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-600 transition-colors w-full"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <div className="flex items-center gap-1 shrink-0 text-gray-400 dark:text-neutral-600 text-[10px] font-bold mr-1 select-none">
            <SlidersHorizontal className="w-3 h-3" />
            <span>Category</span>
          </div>

          <div className="flex items-center gap-1 bg-gray-100/70 dark:bg-neutral-900/60 p-1 rounded-xl border border-gray-200/50 dark:border-neutral-800/50">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 h-6 rounded-lg text-[9px] font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm border border-gray-200/60 dark:border-neutral-700/60'
                    : 'text-gray-500 hover:text-gray-700 dark:text-neutral-500 dark:hover:text-neutral-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Main Grid Content */}
      {loading ? (
        <div className="h-80 flex flex-col items-center justify-center gap-2.5 text-gray-450 dark:text-neutral-500">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="text-xs font-bold uppercase tracking-widest font-syne">Loading Menu Items...</span>
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredItems.map((item) => (
            <MenuItemCard
              key={item.id}
              item={item}
              onEdit={handleEditItemClick}
              onDelete={handleDeleteItem}
              onToggleAvailability={handleToggleAvailability}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0a0a0a] border border-gray-250 dark:border-gray-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3 select-none">
          <div className="w-14 h-14 rounded-full bg-gray-50 dark:bg-neutral-900 flex items-center justify-center border border-gray-100 dark:border-gray-800">
            <PackageOpen className="w-6 h-6 text-gray-400 dark:text-neutral-500 stroke-[1.5]" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h4 className="font-syne font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">
              No Menu Items Found
            </h4>
            <p className="text-xs text-gray-450 dark:text-neutral-500 font-sans leading-relaxed">
              We couldn&apos;t find any items matching your criteria. Try adjusting your search query, selecting another category, or add a brand new item.
            </p>
          </div>
        </div>
      )}

      {/* Add / Edit Item Modal */}
      <MenuItemModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveItem}
        item={editingItem}
      />

    </div>
  );
}
