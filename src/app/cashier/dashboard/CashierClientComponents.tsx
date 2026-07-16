'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { markCashierRequestPaid } from '@/app/actions/cashierActions';
import { getCurrentUser, getUserRole } from '@/utils/authHelpers';
import { 
  Printer, 
  CheckCircle2, 
  CreditCard, 
  AlertTriangle, 
  ShoppingBag, 
  Users, 
  LogOut, 
  RefreshCw,
  Receipt,
  ChevronRight,
  Plus,
  Minus,
  X,
  Search,
  ShoppingCart,
  Check,
  ChevronDown,
  Loader2
} from 'lucide-react';

export interface CashierRequest {
  id: string;
  session_id: string;
  amount: number;
  status: string;
  created_at: string;
  table_number: string;
}

interface ToastNotification {
  id: string;
  message: string;
  table: string;
  amount: number;
}

interface BillItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

interface PosCartItem {
  item: any;
  quantity: number;
}

export default function CashierClientDashboard({ initialRequests }: { initialRequests: CashierRequest[] }) {
  const router = useRouter();
  const [requests, setRequests] = useState<CashierRequest[]>(initialRequests);
  const [selectedRequest, setSelectedRequest] = useState<CashierRequest | null>(
    initialRequests.length > 0 ? initialRequests[0] : null
  );
  
  const [cartItems, setCartItems] = useState<BillItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [restaurantName, setRestaurantName] = useState('DineAI Restaurant');

  // POS State
  const [isPOSOpen, setIsPOSOpen] = useState(false);
  const [dbTables, setDbTables] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [filteredMenu, setFilteredMenu] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [posCart, setPosCart] = useState<PosCartItem[]>([]);
  const [posTableId, setPosTableId] = useState('');
  const [completingPOS, setCompletingPOS] = useState(false);

  // Print-Only state
  const [printData, setPrintData] = useState<any | null>(null);

  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Auth guard — redirect to cashier login if not authenticated
  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      // 1. Get session (fast localStorage lookup)
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;

      if (session?.user) {
        const role = getUserRole(session.user);
        if (role === 'cashier') {
          setAuthChecked(true);
          return;
        }
      }

      // 2. Fetch user directly from network fallback
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;

      if (user) {
        const role = getUserRole(user);
        if (role === 'cashier') {
          setAuthChecked(true);
          return;
        }
      }

      // 3. Listen to auth state transitions
      let resolved = false;
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
        if (!active) return;
        if (newSession?.user) {
          const role = getUserRole(newSession.user);
          if (role === 'cashier') {
            resolved = true;
            setAuthChecked(true);
            subscription.unsubscribe();
            return;
          }
        }
        if (event === 'INITIAL_SESSION' && !newSession) {
          resolved = true;
          router.replace('/cashier/login');
          subscription.unsubscribe();
        }
      });

      // 4. Fallback timeout to prevent blank screens
      setTimeout(() => {
        if (!active || resolved) return;
        subscription.unsubscribe();
        router.replace('/cashier/login');
      }, 1200);
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, [router]);

  // Fetch restaurant name & POS master data
  useEffect(() => {
    const fetchSettingsAndData = async () => {
      try {
        const { data: settings } = await supabase
          .from('restaurant_settings')
          .select('restaurant_name')
          .single();
        if (settings?.restaurant_name) {
          setRestaurantName(settings.restaurant_name);
        }

        const { data: tablesData } = await supabase
          .from('tables')
          .select('id, table_number');
        if (tablesData) {
          setDbTables(tablesData);
          if (tablesData.length > 0) {
            setPosTableId(tablesData[0].id);
          }
        }

        const { data: menuData } = await supabase
          .from('menu_items')
          .select('id, name, price, category, available, image_url');
        if (menuData) {
          const mapped = menuData
            .map((item: any) => ({
              id: item.id,
              name: item.name,
              price: Number(item.price) || 0,
              category: item.category || 'Mains',
              imageUrl: item.image_url || '',
              available: item.available ?? true
            }))
            .filter((item: any) => item.available);
          setMenuItems(mapped);
          setFilteredMenu(mapped);
        }
      } catch (err) {
        console.error('Error fetching dashboard settings/data:', err);
      }
    };
    fetchSettingsAndData();
  }, []);

  // Fetch cart items for the selected request
  useEffect(() => {
    if (!selectedRequest) {
      setCartItems([]);
      return;
    }

    const fetchBillDetails = async () => {
      setLoadingItems(true);
      try {
        const { data: cartData, error: cartError } = await supabase
          .from('cart_items')
          .select('id, quantity, item_id')
          .eq('session_id', selectedRequest.session_id)
          .in('status', ['ordered', 'served']);

        if (cartError) throw cartError;

        const { data: menuData, error: menuError } = await supabase
          .from('menu_items')
          .select('id, name, price');

        if (menuError) throw menuError;

        if (cartData && menuData) {
          const mappedItems: BillItem[] = cartData.map((item: any) => {
            const menu = menuData.find((m: any) => m.id === item.item_id);
            const price = Number(menu?.price) || 0;
            const quantity = Number(item.quantity) || 0;
            return {
              id: item.id,
              name: menu?.name || 'Unknown Item',
              price,
              quantity,
              subtotal: price * quantity
            };
          });
          setCartItems(mappedItems);
        }
      } catch (err) {
        console.error('Error loading bill items:', err);
      } finally {
        setLoadingItems(false);
      }
    };

    fetchBillDetails();
  }, [selectedRequest]);

  // Handle category and search filtering for POS menu
  useEffect(() => {
    let result = menuItems;
    if (selectedCategory !== 'All') {
      result = result.filter(item => item.category?.toLowerCase() === selectedCategory.toLowerCase());
    }
    if (searchQuery.trim()) {
      result = result.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    setFilteredMenu(result);
  }, [selectedCategory, searchQuery, menuItems]);

  // Real-time Postgres subscriptions
  useEffect(() => {
    const channel = supabase.channel(`cashier_dashboard_changes_${Math.random().toString(36).substring(7)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'cashier_requests', filter: 'status=eq.pending' },
        async (payload) => {
          const newReq = payload.new as any;
          
          const { data: tableData } = await supabase
            .from('tables')
            .select('table_number')
            .eq('id', newReq.table_id)
            .single();

          const formattedReq: CashierRequest = {
            id: newReq.id,
            session_id: newReq.session_id,
            amount: newReq.amount,
            status: newReq.status,
            created_at: newReq.created_at,
            table_number: tableData?.table_number || 'Unknown'
          };

          setRequests((prev) => {
            if (prev.some(r => r.id === formattedReq.id)) return prev;
            const updated = [...prev, formattedReq].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
            if (updated.length === 1) {
              setSelectedRequest(formattedReq);
            }
            return updated;
          });

          // Trigger toast
          const toastId = Math.random().toString(36).substring(7);
          setToasts(prev => [...prev, {
            id: toastId,
            message: `New manual payment request`,
            table: formattedReq.table_number,
            amount: formattedReq.amount
          }]);

          setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== toastId));
          }, 5000);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'cashier_requests' },
        (payload) => {
          const updated = payload.new as any;
          if (updated.status === 'completed') {
            setRequests((prev) => {
              const remaining = prev.filter(r => r.id !== updated.id);
              if (selectedRequest?.id === updated.id) {
                setSelectedRequest(remaining.length > 0 ? remaining[0] : null);
              }
              return remaining;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, selectedRequest]);

  const handleMarkPaid = async (requestId: string) => {
    setProcessingId(requestId);
    const result = await markCashierRequestPaid(requestId);
    if (result.success) {
      setRequests(prev => {
        const remaining = prev.filter(r => r.id !== requestId);
        if (selectedRequest?.id === requestId) {
          setSelectedRequest(remaining.length > 0 ? remaining[0] : null);
        }
        return remaining;
      });
    } else {
      alert(result.error || 'Failed to mark as paid.');
    }
    setProcessingId(null);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/cashier/login');
  };

  // Trigger print logic
  const printBill = (request: CashierRequest, items: BillItem[]) => {
    const sub = items.reduce((acc, item) => acc + item.subtotal, 0);
    const rawServiceCharge = request.amount - sub;
    const serv = Math.max(0, rawServiceCharge);
    
    setPrintData({
      refId: request.id.slice(0, 8).toUpperCase(),
      tableName: request.table_number,
      createdAt: request.created_at,
      items: items.map(i => ({ name: i.name, quantity: i.quantity, subtotal: i.subtotal })),
      subtotal: sub,
      serviceCharge: serv,
      total: request.amount
    });

    setTimeout(() => {
      window.print();
    }, 100);
  };

  // Add / Remove from POS cart
  const addToPosCart = (item: any) => {
    setPosCart(prev => {
      const existing = prev.find(i => i.item.id === item.id);
      if (existing) {
        return prev.map(i => i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const removeFromPosCart = (itemId: string) => {
    setPosCart(prev => {
      const existing = prev.find(i => i.item.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(i => i.item.id === itemId ? { ...i, quantity: i.quantity - 1 } : i);
      }
      return prev.filter(i => i.item.id !== itemId);
    });
  };

  // Create POS Walk-in order & process payments
  const handleCompletePOS = async () => {
    if (posCart.length === 0) return;
    setCompletingPOS(true);

    try {
      // 1. Create a session on the selected table
      const { data: session, error: sessionErr } = await supabase
        .from('sessions')
        .insert({
          table_id: posTableId,
          is_active: false,
          status: 'completed'
        })
        .select()
        .single();
      if (sessionErr) throw sessionErr;

      // 2. Create a guest for this session
      const { data: guest, error: guestErr } = await supabase
        .from('guests')
        .insert({
          session_id: session.id,
          guest_token: 'POS-WALKIN-' + Math.random().toString(36).substring(7),
          nickname: 'Walk-In Guest'
        })
        .select()
        .single();
      if (guestErr) throw guestErr;

      // 3. Insert cart items as 'served' and 'paid'
      const cartInserts = posCart.map(c => ({
        session_id: session.id,
        guest_id: guest.id,
        item_id: c.item.id,
        quantity: c.quantity,
        status: 'served',
        is_paid: true
      }));

      const { error: cartErr } = await supabase
        .from('cart_items')
        .insert(cartInserts);
      if (cartErr) throw cartErr;

      // 4. Create payment record
      const sub = posCart.reduce((acc, c) => acc + (c.item.price * c.quantity), 0);
      const serv = 100; // standard flat service charge
      const total = sub + serv;

      const { error: paymentErr } = await supabase
        .from('payments')
        .insert({
          session_id: session.id,
          amount: total,
          payment_method: 'manual'
        });
      if (paymentErr) throw paymentErr;

      const tableData = dbTables.find(t => t.id === posTableId);

      // Trigger print preview
      setPrintData({
        refId: session.id.slice(0, 8).toUpperCase(),
        tableName: tableData?.table_number || 'Walk-In',
        createdAt: new Date().toISOString(),
        items: posCart.map(c => ({ name: c.item.name, quantity: c.quantity, subtotal: c.item.price * c.quantity })),
        subtotal: sub,
        serviceCharge: serv,
        total: total
      });

      setTimeout(() => {
        window.print();
      }, 100);

      // Reset POS Cart
      setPosCart([]);
      setIsPOSOpen(false);
    } catch (err) {
      console.error('Error completing walk-in order:', err);
      alert('Failed to complete POS order.');
    } finally {
      setCompletingPOS(false);
    }
  };

  const categories = ['All', 'Mains', 'Starters', 'Beverages', 'Desserts'];
  const posSubtotal = posCart.reduce((acc, c) => acc + (c.item.price * c.quantity), 0);
  const posTotal = posSubtotal > 0 ? posSubtotal + 200 : 0;

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#080b10] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-emerald-400 animate-spin" />
      </div>
    );
  }

  // Calculate bill pricing details for selected request
  const subtotal = cartItems.reduce((acc, item) => acc + item.subtotal, 0);
  const rawServiceCharge = selectedRequest ? selectedRequest.amount - subtotal : 0;
  const serviceCharge = Math.max(0, rawServiceCharge);

  return (
    <div className="p-6 max-w-7xl mx-auto relative min-h-screen flex flex-col gap-6 bg-[#0A0C10]">
      
      {/* Dynamic @media print stylesheet for premium POS checks */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #receipt-print-area, #receipt-print-area * {
            visibility: visible;
          }
          #receipt-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            display: block !important;
            color: black !important;
            background: white !important;
            font-family: 'Courier New', Courier, monospace !important;
            padding: 20px;
          }
        }
      `}} />

      {/* ── Hidden Print-Only Receipt Area ── */}
      {printData && (
        <div id="receipt-print-area" className="hidden">
          <div className="text-center space-y-1 mb-6">
            <h2 className="text-xl font-bold tracking-tight uppercase">{restaurantName}</h2>
            <p className="text-[12px]">DineAI SaaS Cashier Terminal Receipt</p>
            <p className="text-[11px] text-gray-500">Date: {new Date(printData.createdAt).toLocaleString()}</p>
            <p className="text-[11px] text-gray-500">Bill Ref: {printData.refId}</p>
          </div>

          <div className="border-t border-b border-dashed border-black py-3 my-4">
            <div className="flex justify-between font-bold text-sm">
              <span>TABLE: {printData.tableName}</span>
              <span>POS RECEIPT</span>
            </div>
          </div>

          <div className="space-y-2 mb-6">
            <div className="grid grid-cols-12 text-[12px] font-bold border-b border-gray-200 pb-1">
              <span className="col-span-6">Item Description</span>
              <span className="col-span-2 text-center">Qty</span>
              <span className="col-span-4 text-right">Amount</span>
            </div>

            {printData.items.map((item: any, idx: number) => (
              <div key={idx} className="grid grid-cols-12 text-[12px]">
                <span className="col-span-6 truncate">{item.name}</span>
                <span className="col-span-2 text-center">{item.quantity}</span>
                <span className="col-span-4 text-right">{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed border-black pt-3 space-y-1.5 text-[12px]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{formatCurrency(printData.subtotal)}</span>
            </div>
            {printData.serviceCharge > 0 && (
              <div className="flex justify-between">
                <span>Service Charge:</span>
                <span>{formatCurrency(printData.serviceCharge)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm border-t border-black pt-2 mt-2">
              <span>TOTAL DUE:</span>
              <span>{formatCurrency(printData.total)}</span>
            </div>
          </div>

          <div className="text-center mt-10 space-y-1">
            <p className="text-[12px] font-bold">Thank You For Your Order!</p>
            <p className="text-[10px] text-gray-400">Powered by DineAI SaaS Platform</p>
          </div>
        </div>
      )}

      {/* ── Cashier Header ── */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5 select-none">
        <div>
          <h1 className="text-xl font-sans font-black text-white tracking-tight flex items-center gap-3">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 font-syne">
              {restaurantName}
            </span>
            <span className="text-xs font-semibold text-neutral-500 font-sans">Cashier Terminal</span>
          </h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">Process billing requests and manage table transactions.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPOSOpen(true)}
            className="h-8 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black text-[11px] font-bold flex items-center gap-2 cursor-pointer transition-all duration-200 select-none shadow-[0_4px_15px_rgba(245,158,11,0.2)]"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Open Quick POS</span>
          </button>

          <div className="flex items-center gap-2 bg-emerald-500/10 px-3.5 py-1.5 rounded-full border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">System Live</span>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 rounded-xl text-neutral-500 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Main Split-Screen Panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow">
        
        {/* LEFT COLUMN: Payment Requests List */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest select-none">
              Checkout Requests ({requests.length})
            </h3>
          </div>

          <div className="flex-grow space-y-3 overflow-y-auto max-h-[70vh] pr-1 scrollbar-none">
            {requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center text-neutral-600 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                <Receipt className="w-10 h-10 mb-3 opacity-30 animate-pulse" />
                <p className="text-xs font-bold">All clear</p>
                <p className="text-[10px] text-neutral-500 mt-0.5">No pending customer checkouts.</p>
              </div>
            ) : (
              requests.map((req) => {
                const isSelected = selectedRequest?.id === req.id;
                return (
                  <div
                    key={req.id}
                    onClick={() => setSelectedRequest(req)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between select-none relative overflow-hidden group
                      ${isSelected
                        ? 'border-amber-500/40 bg-amber-500/[0.04] shadow-[0_8px_30px_rgba(245,158,11,0.06)]'
                        : 'border-white/[0.05] bg-white/[0.01] hover:border-white/10 hover:bg-white/[0.02]'
                      }
                    `}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-neutral-400 group-hover:text-neutral-350">
                          Table
                        </span>
                        <h4 className="text-base font-black text-white">{req.table_number}</h4>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-sans">
                        {new Date(req.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="text-right space-y-1 z-10">
                      <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">Due</p>
                      <p className="text-base font-black text-white font-mono">{formatCurrency(req.amount)}</p>
                    </div>

                    {isSelected && (
                      <div className="absolute right-0 top-0 bottom-0 w-1 bg-amber-500" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: POS Billing Receipt Details View */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {!selectedRequest ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="h-full min-h-[480px] flex flex-col items-center justify-center border border-dashed border-white/5 rounded-2xl bg-white/[0.01] text-neutral-500 text-center p-8 select-none"
              >
                <div className="w-14 h-14 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-4">
                  <Receipt className="w-6 h-6 text-neutral-400" />
                </div>
                <h4 className="text-sm font-bold text-neutral-300">Terminal Idle</h4>
                <p className="text-[10px] text-neutral-500 mt-1 max-w-[240px]">
                  Select a pending table check from the left side panel to review menu orders and generate printing receipts.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={selectedRequest.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="bg-[#11131A] border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl flex flex-col min-h-[500px]"
              >
                {/* Billing Header Banner */}
                <div className="p-5 bg-gradient-to-r from-amber-500/10 to-transparent border-b border-white/[0.06] flex items-center justify-between">
                  <div className="space-y-1 select-none">
                    <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Selected Check</span>
                    <h2 className="text-lg font-black text-white">Table {selectedRequest.table_number} Details</h2>
                  </div>
                  <button
                    onClick={() => printBill(selectedRequest, cartItems)}
                    className="h-8 px-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer select-none"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Bill</span>
                  </button>
                </div>

                {/* Bill Items List Breakdown */}
                <div className="p-5 flex-grow space-y-4 overflow-y-auto max-h-[300px] scrollbar-none">
                  <h4 className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest select-none">
                    Ordered Dishes & Beverages
                  </h4>

                  {loadingItems ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-neutral-400">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                      <span className="text-xs font-semibold">Fetching items from kitchen...</span>
                    </div>
                  ) : cartItems.length === 0 ? (
                    <p className="text-xs text-neutral-500 italic py-6 select-none text-center">
                      No kitchen orders mapped to this checkout session.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {cartItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-white/[0.03]"
                        >
                          <div className="space-y-0.5">
                            <span className="text-xs font-bold text-white block">{item.name}</span>
                            <span className="text-[10px] text-neutral-500 font-mono">
                              {formatCurrency(item.price)} x {item.quantity}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-bold text-white">
                            {formatCurrency(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Subtotals & Receipt Finalization Footer Panel */}
                <div className="p-5 bg-black/30 border-t border-white/[0.06] mt-auto space-y-4 select-none">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-neutral-400">
                      <span>Subtotal</span>
                      <span className="font-mono">{formatCurrency(subtotal)}</span>
                    </div>
                    {serviceCharge > 0 && (
                      <div className="flex justify-between text-neutral-400">
                        <span>Service Charge</span>
                        <span className="font-mono">{formatCurrency(serviceCharge)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-black text-white border-t border-white/5 pt-2 mt-2">
                      <span>Total Invoice</span>
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-400 font-mono">
                        {formatCurrency(selectedRequest.amount)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleMarkPaid(selectedRequest.id)}
                    disabled={processingId === selectedRequest.id}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white text-[12px] font-bold py-3.5 rounded-xl transition-all active:scale-[0.98] shadow-[0_4px_20px_rgba(16,185,129,0.2)] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {processingId === selectedRequest.id ? (
                      <Loader2 className="animate-spin w-4 h-4" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete & Close Session (Mark as Paid)</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* ── FULL SCREEN MODAL: QUICK POS TERMINAL ── */}
      {isPOSOpen && (
        <div className="fixed inset-0 z-50 bg-[#07090E]/98 backdrop-blur-md flex flex-col font-sans text-white overflow-hidden animate-in fade-in duration-200">
          
          {/* Header */}
          <div className="h-16 px-6 border-b border-white/5 flex items-center justify-between select-none">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                <ShoppingCart className="w-4 h-4 text-amber-500" />
              </div>
              <div>
                <h2 className="text-sm font-black tracking-tight text-white uppercase font-syne">DineAI POS Terminal</h2>
                <p className="text-[10px] text-neutral-500">Walk-in and takeaway invoice generator.</p>
              </div>
            </div>

            <button
              onClick={() => {
                setPosCart([]);
                setIsPOSOpen(false);
              }}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* POS Workspace Split */}
          <div className="flex-1 grid grid-cols-12 overflow-hidden">
            
            {/* LEFT WORKSPACE: Menu Items & Filter (7 cols) */}
            <div className="col-span-8 p-6 flex flex-col gap-4 overflow-hidden border-r border-white/5">
              
              {/* Category Pills & Search */}
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none w-full sm:w-auto">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`h-7 px-3.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer select-none
                        ${selectedCategory === cat
                          ? 'bg-amber-500 text-black font-extrabold shadow-md'
                          : 'bg-white/5 border border-white/5 text-neutral-400 hover:text-white hover:bg-white/10'
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-64 select-none">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search menu..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-8 pl-9 pr-4 bg-white/5 border border-white/5 rounded-full text-[11px] text-white focus:outline-none focus:border-amber-500/40 transition-colors"
                  />
                </div>
              </div>

              {/* Menu Grid */}
              <div className="flex-1 overflow-y-auto pr-1 scrollbar-none grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-6">
                {filteredMenu.map(item => (
                  <div
                    key={item.id}
                    onClick={() => addToPosCart(item)}
                    className="bg-[#11131B]/50 border border-white/[0.05] hover:border-amber-500/20 rounded-xl overflow-hidden cursor-pointer transition-all hover:-translate-y-1 flex flex-col group"
                  >
                    <div className="h-24 bg-white/5 relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80'}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">{item.category}</span>
                        <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                      </div>
                      <div className="flex justify-between items-center pt-1.5 border-t border-white/[0.03]">
                        <span className="text-xs font-mono font-black text-amber-400">{formatCurrency(item.price)}</span>
                        <span className="w-5 h-5 rounded-full bg-white/5 group-hover:bg-amber-500 text-neutral-400 group-hover:text-black transition-colors flex items-center justify-center text-[10px] font-black">+</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT WORKSPACE: Current Cart & Table Selection (4 cols) */}
            <div className="col-span-4 p-6 flex flex-col gap-5 overflow-hidden">
              <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest select-none flex items-center gap-2">
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Selected Items ({posCart.reduce((sum, c) => sum + c.quantity, 0)})</span>
              </h3>

              {/* Cart List */}
              <div className="flex-1 overflow-y-auto pr-1 scrollbar-none space-y-2.5">
                {posCart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-neutral-600 select-none py-12">
                    <ShoppingCart className="w-10 h-10 mb-3 opacity-20" />
                    <p className="text-xs font-bold">Cart is empty</p>
                    <p className="text-[10px] text-neutral-500 mt-0.5">Tap menu cards to add items.</p>
                  </div>
                ) : (
                  posCart.map(({ item, quantity }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-white/[0.01] border border-white/[0.04] rounded-xl"
                    >
                      <div className="min-w-0 pr-2 space-y-0.5">
                        <span className="text-xs font-bold text-white block truncate">{item.name}</span>
                        <span className="text-[10px] text-neutral-555 font-mono">
                          {formatCurrency(item.price)} x {quantity}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 select-none">
                        <button
                          onClick={() => removeFromPosCart(item.id)}
                          className="w-5.5 h-5.5 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center text-white"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-mono font-bold text-white min-w-4 text-center">{quantity}</span>
                        <button
                          onClick={() => addToPosCart(item)}
                          className="w-5.5 h-5.5 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Settings & Total Checkout */}
              <div className="mt-auto space-y-4 pt-4 border-t border-white/5 bg-[#07090E]/60 select-none">
                
                {/* Table Dropdown Selection */}
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest block">
                    Dining Table Selector
                  </label>
                  <div className="relative">
                    <select
                      value={posTableId}
                      onChange={(e) => setPosTableId(e.target.value)}
                      className="w-full h-9 pl-3.5 pr-8 bg-white/5 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/40 transition-colors appearance-none cursor-pointer"
                    >
                      {dbTables.map(table => (
                        <option key={table.id} value={table.id} className="bg-[#0A0C10] text-white">
                          {table.table_number.startsWith('Table') ? table.table_number : `Table ${table.table_number}`}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Subtotals */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-neutral-400">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatCurrency(posSubtotal)}</span>
                  </div>
                  {posSubtotal > 0 && (
                    <div className="flex justify-between text-neutral-400">
                      <span>Service Charge</span>
                      <span className="font-mono">{formatCurrency(200)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black text-white border-t border-white/5 pt-2 mt-2">
                    <span>Grand Total</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-400 font-mono">
                      {formatCurrency(posTotal)}
                    </span>
                  </div>
                </div>

                {/* Complete Button */}
                <button
                  onClick={handleCompletePOS}
                  disabled={posCart.length === 0 || completingPOS}
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:from-neutral-800 disabled:to-neutral-900 disabled:text-neutral-500 disabled:cursor-not-allowed disabled:shadow-none text-black text-[12px] font-black py-3.5 rounded-xl transition-all active:scale-[0.98] shadow-[0_4px_20px_rgba(245,158,11,0.2)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {completingPOS ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Complete & Print POS Check</span>
                    </>
                  )}
                </button>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* ── Premium Real-Time Toast Alerts ── */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className="bg-[#1C1F26]/95 backdrop-blur-xl border border-amber-500/30 rounded-2xl p-4 shadow-2xl flex items-start gap-4 min-w-[300px] pointer-events-auto select-none"
            >
              <div className="bg-amber-500/20 p-2 rounded-xl text-amber-400 mt-0.5 animate-pulse">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-amber-400 font-bold text-xs uppercase tracking-wider">{toast.message}</h4>
                <p className="text-white font-semibold text-xs mt-1">
                  Table {toast.table} 
                  <span className="text-neutral-400 font-normal font-mono ml-2">
                    ({formatCurrency(toast.amount)})
                  </span>
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
