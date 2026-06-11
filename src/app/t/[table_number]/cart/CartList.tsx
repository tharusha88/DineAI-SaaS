'use client';

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { updateCartItemQuantity } from '@/app/actions/cartActions';
import { supabase } from '@/utils/supabase/client';
import CheckoutButton from '@/components/CheckoutButton';

interface CartItem {
  id: string;
  session_id: string;
  guest_id: string;
  item_id: string;
  quantity: number;
  status: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
}

interface CartListProps {
  initialCartItems: CartItem[];
  menuItems: MenuItem[];
  sessionId: string;
}

export default function CartList({ initialCartItems, menuItems, sessionId }: CartListProps) {
  const params = useParams();
  const table_number = params?.table_number as string;
  const [cartItems, setCartItems] = useState<CartItem[]>(initialCartItems);
  const [isPending, startTransition] = useTransition();

  // 1. Subscribe to Supabase Realtime changes on cart_items for this session
  useEffect(() => {
    const channel = supabase
      .channel(`cart_items_page_${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cart_items',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;

          if (eventType === 'INSERT') {
            setCartItems((prev) => {
              if (prev.some((item) => item.id === newRecord.id)) return prev;
              return [...prev, newRecord as CartItem];
            });
          } else if (eventType === 'UPDATE') {
            setCartItems((prev) =>
              prev.map((item) => (item.id === newRecord.id ? (newRecord as CartItem) : item))
            );
          } else if (eventType === 'DELETE') {
            setCartItems((prev) => {
              const deletedId = oldRecord?.id;
              if (!deletedId) return prev;
              return prev.filter((item) => item.id !== deletedId);
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  const handleQuantityChange = (cartItemId: string, currentQty: number, delta: number) => {
    const nextQty = currentQty + delta;
    
    // Optimistic UI Update: change state locally first
    setCartItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((item) => item.id !== cartItemId);
      } else {
        return prev.map((item) =>
          item.id === cartItemId ? { ...item, quantity: nextQty } : item
        );
      }
    });

    startTransition(async () => {
      const result = await updateCartItemQuantity(cartItemId, nextQty);
      if (!result.success) {
        console.error('Failed to update cart item quantity on server:', result.error);
        // We don't strictly need to revert because the realtime channel or a subsequent 
        // fetch will resync.
      }
    });
  };

  // Only display items with status == 'added' in cart listing
  const activeCartItems = useMemo(() => {
    return cartItems.filter((item) => item.status === 'added');
  }, [cartItems]);

  const itemsWithPricing = useMemo(() => {
    return activeCartItems
      .map((item) => {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (!matchedMenu) return null;
        return {
          ...item,
          name: matchedMenu.name,
          price: matchedMenu.price,
          imageUrl: matchedMenu.imageUrl,
          category: matchedMenu.category,
          totalItemPrice: matchedMenu.price * item.quantity,
        };
      })
      .filter(Boolean) as Array<{
        id: string;
        session_id: string;
        guest_id: string;
        item_id: string;
        quantity: number;
        status: string;
        name: string;
        price: number;
        imageUrl: string;
        category: string;
        totalItemPrice: number;
      }>;
  }, [activeCartItems, menuItems]);

  const subtotal = useMemo(() => {
    return itemsWithPricing.reduce((sum, item) => sum + item.totalItemPrice, 0);
  }, [itemsWithPricing]);

  const serviceCharge = subtotal * 0.10;
  const total = subtotal + serviceCharge;

  if (itemsWithPricing.length === 0) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center text-center p-8 border border-border-custom rounded-3xl bg-background/30 backdrop-blur-sm shadow-[0_12px_40px_rgba(0,0,0,0.03)] min-h-[350px] animate-scale-up font-sans">
        <div className="w-16 h-16 rounded-full bg-accent/40 border border-border-custom flex items-center justify-center mb-4 text-text/40">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-7 h-7"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-serif font-bold">Your cart is empty</h2>
        <p className="text-xs text-text/60 mt-2 max-w-[240px] leading-relaxed">
          Select delicious items from our culinary menu to place an order.
        </p>
        <Link
          href={`/t/${table_number}/menu`}
          className="mt-6 inline-flex bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-black uppercase tracking-widest px-6 py-3.5 rounded-xl transition-all active:scale-95 shadow-md shadow-primary/10"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className={`space-y-6 flex-grow flex flex-col justify-between transition-opacity duration-300 ${isPending ? 'opacity-70' : 'opacity-100'}`}>
      <div className="space-y-3">
        {itemsWithPricing.map((item, idx) => {
          const delayClass = 
            idx % 3 === 0 ? 'delay-100' : 
            idx % 3 === 1 ? 'delay-200' : 
            'delay-300';
            
          return (
            <div
              key={item.id}
              className={`flex bg-accent/20 border border-border-custom rounded-2xl p-3 gap-4 shadow-sm hover:border-primary/20 transition-all duration-300 animate-slide-up ${delayClass}`}
            >
              {/* Item Image */}
              <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-accent/40 border border-border-custom">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Item Details */}
              <div className="flex flex-col justify-between flex-grow min-w-0 font-sans">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif font-bold text-text text-sm leading-snug truncate">
                      {item.name}
                    </h3>
                    <span className="font-sans font-black text-text text-sm shrink-0">
                      ${item.totalItemPrice.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[8px] text-primary font-black tracking-widest uppercase mt-0.5">
                    {item.category}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-2">
                  <span className="text-[11px] text-text/50 font-medium">
                    ${item.price.toFixed(2)} each
                  </span>
                  
                  {/* Quantity controls */}
                  <div className="flex items-center gap-3.5 bg-background border border-border-custom/80 rounded-lg px-2 py-1 shadow-sm">
                    <button
                      onClick={() => handleQuantityChange(item.id, item.quantity, -1)}
                      disabled={isPending}
                      className="p-0.5 rounded text-text/60 hover:bg-accent/40 hover:text-text transition-all cursor-pointer disabled:opacity-50 select-none"
                    >
                      {item.quantity === 1 ? (
                        /* Trash Icon */
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                        </svg>
                      ) : (
                        /* Minus Sign */
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                        </svg>
                      )}
                    </button>
                    <span className="text-[11px] font-black text-text w-3 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleQuantityChange(item.id, item.quantity, 1)}
                      disabled={isPending}
                      className="p-0.5 rounded text-text/60 hover:bg-accent/40 hover:text-text transition-all cursor-pointer disabled:opacity-50 select-none"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Price Calculations Summary Card (Receipt Style) */}
      <div className="bg-accent/10 border border-border-custom rounded-2xl p-5 mt-8 space-y-4 shadow-sm animate-slide-up delay-300">
        <h4 className="text-[10px] uppercase font-black tracking-widest text-text/40 border-b border-dashed border-border-custom pb-2 font-sans">
          Gastronomy Receipt
        </h4>

        <div className="space-y-2.5 text-xs font-sans font-medium">
          <div className="flex justify-between">
            <span className="text-text/60">Subtotal</span>
            <span className="font-bold text-text">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text/60">Service Charge (10%)</span>
            <span className="font-bold text-text">${serviceCharge.toFixed(2)}</span>
          </div>

          <div className="border-t-2 border-double border-border-custom pt-4 flex justify-between items-baseline mb-4">
            <span className="text-sm font-serif font-bold">Total Price</span>
            <span className="text-2xl font-sans font-black text-primary animate-fade-in">
              ${total.toFixed(2)}
            </span>
          </div>

          <div className="pt-4 border-t border-dashed border-border-custom/60">
            <CheckoutButton session_id={sessionId} />
          </div>
        </div>
      </div>
    </div>
  );
}
