'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { supabase } from '@/utils/supabase/client';
import { 
  clearTableSession, 
  createNewTable, 
  deleteTable 
} from '@/app/actions/tableActions';
import { 
  LayoutGrid, 
  Users, 
  DollarSign, 
  Sparkles, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  RefreshCw, 
  X,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Clock,
  UtensilsCrossed
} from 'lucide-react';

interface Guest {
  id: string;
  nickname: string;
}

interface Session {
  id: string;
  is_active: boolean;
  created_at: string;
  guests?: Guest[];
}

interface DatabaseTable {
  id: string;
  table_number: string;
  status: string;
  sessions?: Session[];
}

interface TableStatusMapped {
  id: string;
  number: string;
  rawNumber: string;
  status: 'occupied' | 'available';
  billAmount: number;
  guestsCount: number;
  timeElapsed: string;
  minutesElapsed: number;
  activeSessionId?: string;
  guestsList: string[];
  orders: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    status: string;
    subtotal: number;
  }[];
}

export default function LiveTablesPage() {
  const [tables, setTables] = useState<TableStatusMapped[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Expanded tables state tracking (table ID -> boolean)
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({});

  // Dialog / Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTableNum, setNewTableNum] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Custom Confirmation Dialogs
  const [confirmClearSession, setConfirmClearSession] = useState<{ tableId: string, sessionId: string, tableNumber: string } | null>(null);
  const [confirmDeleteTable, setConfirmDeleteTable] = useState<{ tableId: string, tableNumber: string } | null>(null);

  // Success / Error Alerts
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const triggerAlert = (type: 'success' | 'error', text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => {
      setAlertMsg(null);
    }, 4000);
  };

  const fetchTablesData = async (showLoadingIndicator = false) => {
    try {
      if (showLoadingIndicator) {
        setRefreshing(true);
      }

      // 1. Fetch tables, sessions, and guests
      const { data: tablesData, error: tablesError } = await supabase
        .from('tables')
        .select(`
          id,
          table_number,
          status,
          sessions (
            id,
            is_active,
            created_at,
            guests (
              id,
              nickname
            )
          )
        `);

      if (tablesError) throw tablesError;

      // 2. Fetch all active/added/served cart items
      const { data: cartItemsData, error: cartItemsError } = await supabase
        .from('cart_items')
        .select('id, session_id, item_id, quantity, status')
        .in('status', ['added', 'ordered', 'served']);

      if (cartItemsError) throw cartItemsError;

      // 3. Fetch all menu items for pricing and labels mapping
      const { data: menuItemsData, error: menuItemsError } = await supabase
        .from('menu_items')
        .select('id, name, price');

      if (menuItemsError) throw menuItemsError;

      if (tablesData && cartItemsData && menuItemsData) {

        // Map and sort tables
        const sortedData = [...tablesData].sort((a, b) => {
          const numA = parseInt(a.table_number.replace(/\D/g, '')) || 0;
          const numB = parseInt(b.table_number.replace(/\D/g, '')) || 0;
          return numA - numB;
        });

        const mapped: TableStatusMapped[] = sortedData.map((table: any) => {
          const activeSession = table.sessions?.find((s: any) => s.is_active === true);
          const isOccupied = table.status === 'occupied' || !!activeSession;

          let billAmount = 0;
          let guestsCount = 0;
          let timeElapsed = '';
          let minutesElapsed = 0;
          let guestsList: string[] = [];
          let ordersMapped: TableStatusMapped['orders'] = [];

          if (activeSession) {
            guestsCount = activeSession.guests?.length || 0;
            guestsList = activeSession.guests?.map((g: any) => g.nickname) || [];

            // Session Duration calculation
            if (activeSession.created_at) {
              const elapsedMs = Date.now() - new Date(activeSession.created_at).getTime();
              const minutes = Math.floor(elapsedMs / 60000);
              minutesElapsed = minutes;
              if (minutes < 1) {
                timeElapsed = 'Just now';
              } else if (minutes < 60) {
                timeElapsed = `${minutes}m ago`;
              } else {
                const hours = Math.floor(minutes / 60);
                const remainingMins = minutes % 60;
                timeElapsed = `${hours}h ${remainingMins}m ago`;
              }
            }

            // Find all cart items for this active session
            const activeCartItems = cartItemsData.filter((c: any) => c.session_id === activeSession.id);

            ordersMapped = activeCartItems.map((cartItem: any) => {
              const menu = menuItemsData.find((m: any) => m.id === cartItem.item_id);
              const priceLKR = Number(menu?.price) || 0;
              const qty = Number(cartItem.quantity) || 0;
              const subtotal = priceLKR * qty;

              billAmount += subtotal;

              return {
                id: cartItem.id,
                name: menu?.name || 'Unknown Item',
                price: priceLKR,
                quantity: qty,
                status: cartItem.status,
                subtotal
              };
            });
          }

          const numberStr = table.table_number.startsWith('Table')
            ? table.table_number
            : `Table ${table.table_number.padStart(2, '0')}`;

          return {
            id: table.id,
            number: numberStr,
            rawNumber: table.table_number,
            status: isOccupied ? 'occupied' : 'available',
            billAmount,
            guestsCount: isOccupied ? guestsCount : 0,
            timeElapsed: isOccupied ? timeElapsed : '',
            minutesElapsed: isOccupied ? minutesElapsed : 0,
            activeSessionId: activeSession?.id,
            guestsList,
            orders: ordersMapped
          };
        });

        setTables(mapped);
      }
    } catch (err) {
      console.error('Error fetching tables dashboard status:', err);
      triggerAlert('error', 'Failed to retrieve tables status from live database.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTablesData(false);

    const interval = setInterval(() => {
      fetchTablesData(false);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleAddTableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const code = newTableNum.trim();
    if (!code) return;

    setModalLoading(true);
    try {
      const res = await createNewTable(code);
      if (res.success) {
        triggerAlert('success', `Table "${code}" created successfully.`);
        setIsAddModalOpen(false);
        setNewTableNum('');
        fetchTablesData(true);
      } else {
        setModalError(res.error || 'Could not save the new table.');
      }
    } catch (error) {
      setModalError('Server action execution error occurred.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleClearSessionConfirm = async () => {
    if (!confirmClearSession) return;
    const { tableId, sessionId, tableNumber } = confirmClearSession;
    
    setConfirmClearSession(null);
    setRefreshing(true);
    
    startTransition(async () => {
      try {
        const res = await clearTableSession(tableId, sessionId);
        if (res.success) {
          triggerAlert('success', `Session finalized for ${tableNumber}. Table cleared.`);
          fetchTablesData(true);
        } else {
          triggerAlert('error', res.error || 'Failed to clear session.');
        }
      } catch (err) {
        triggerAlert('error', 'Unexpected error closing table session.');
      }
    });
  };

  const handleDeleteTableConfirm = async () => {
    if (!confirmDeleteTable) return;
    const { tableId, tableNumber } = confirmDeleteTable;

    setConfirmDeleteTable(null);
    setRefreshing(true);

    startTransition(async () => {
      try {
        const res = await deleteTable(tableId);
        if (res.success) {
          triggerAlert('success', `Table "${tableNumber}" was deleted successfully.`);
          fetchTablesData(true);
        } else {
          triggerAlert('error', res.error || 'Failed to delete table.');
        }
      } catch (err) {
        triggerAlert('error', 'Unexpected error deleting table.');
      }
    });
  };

  const toggleExpandTable = (id: string) => {
    setExpandedTables(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Helper formatting for currency
  const formatLKR = (val: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Calculations for Metrics Cards
  const totalTables = tables.length;
  const occupiedTables = tables.filter(t => t.status === 'occupied').length;
  const availableTables = totalTables - occupiedTables;
  const totalActiveGuests = tables.reduce((acc, t) => acc + t.guestsCount, 0);
  const totalPendingBilling = tables.reduce((acc, t) => acc + t.billAmount, 0);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm font-sans font-bold text-gray-400 dark:text-neutral-500 animate-pulse">
          Synchronizing DineAI Live Tables...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-6 select-none font-sans relative">
      
      {/* Toast Notification Banner */}
      {alertMsg && (
        <div className={`fixed bottom-6 right-6 z-55 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5
          ${alertMsg.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-850 dark:text-emerald-300' 
            : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/90 dark:border-rose-850 dark:text-rose-300'
          }
        `}>
          {alertMsg.type === 'success' ? (
            <CheckCircle className="w-5 h-5 shrink-0 text-emerald-500" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500" />
          )}
          <span className="text-xs font-bold font-sans">{alertMsg.text}</span>
        </div>
      )}

      {/* Confirmation Dialog - Clear Session */}
      {confirmClearSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0c0c0c] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-amber-500 dark:text-amber-400">
              <HelpCircle className="w-6 h-6 shrink-0" />
              <h4 className="text-base font-syne font-extrabold tracking-tight">Finalize Dining Session?</h4>
            </div>
            <p className="text-xs text-gray-500 dark:text-neutral-450 leading-relaxed font-sans">
              Are you sure you want to end the session for <strong className="text-gray-900 dark:text-white">{confirmClearSession.tableNumber}</strong>? 
              This will deactivate the guest checkout portal, set the table back to Available, and mark pending waiter calls as resolved.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmClearSession(null)}
                className="h-10 px-4 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 text-xs font-bold cursor-pointer transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleClearSessionConfirm}
                className="h-10 px-5 rounded-xl bg-primary hover:bg-[#FF6611] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer shadow-md shadow-primary/15 transition-all"
              >
                Clear Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog - Delete Table */}
      {confirmDeleteTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0c0c0c] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-500 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h4 className="text-base font-syne font-extrabold tracking-tight">Remove Dining Table?</h4>
            </div>
            <p className="text-xs text-gray-500 dark:text-neutral-450 leading-relaxed font-sans">
              Are you sure you want to permanently delete <strong className="text-gray-900 dark:text-white">{confirmDeleteTable.tableNumber}</strong>? 
              This action cannot be undone. You can only delete tables with no active dining sessions.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmDeleteTable(null)}
                className="h-10 px-4 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 text-xs font-bold cursor-pointer transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteTableConfirm}
                className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer shadow-md shadow-rose-600/15 transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 dark:border-neutral-900 pb-2">
        <div className="space-y-0.5">
          <h2 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">
            Live Tables Hub
          </h2>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500">
            Monitor real-time layouts, track occupied tables, guests, and manage active session details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchTablesData(true)}
            disabled={refreshing}
            className="h-8 w-8 rounded-xl bg-gray-50 border border-gray-200/80 dark:bg-neutral-900 dark:border-neutral-800 text-gray-400 hover:text-gray-700 dark:hover:text-neutral-300 flex items-center justify-center transition-all cursor-pointer select-none"
            title="Refresh Live Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="h-8 px-3 rounded-xl bg-gray-950 dark:bg-neutral-800 hover:bg-gray-800 dark:hover:bg-neutral-700 text-white text-[10px] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Create Table</span>
          </button>
        </div>
      </div>

      {/* Overview Analytics Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        
        {/* Metric 1: Total Configured Tables */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-4 flex flex-col justify-between gap-2 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">Total Tables</span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <LayoutGrid className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-xl font-black text-gray-900 dark:text-white tracking-tight leading-none">{totalTables}</p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2">Active configuration</p>
          </div>
        </div>

        {/* Metric 2: Occupied vs Available */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-4 flex flex-col justify-between gap-2 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">Occupied Status</span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-xl font-black text-gray-900 dark:text-white tracking-tight leading-none">
              {occupiedTables}<span className="text-[11px] font-semibold text-gray-400 dark:text-neutral-500"> / {availableTables} free</span>
            </p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2">
              {occupiedTables > 0 ? (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Dining sessions live
                </span>
              ) : 'All available'}
            </p>
          </div>
        </div>

        {/* Metric 3: Active Guests Count */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-4 flex flex-col justify-between gap-2 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">Active Guests</span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-xl font-black text-gray-900 dark:text-white tracking-tight leading-none flex items-baseline gap-1.5">
              {totalActiveGuests}<span className="text-[11px] font-semibold text-gray-400 dark:text-neutral-500">pax</span>
            </p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2">Currently connected</p>
          </div>
        </div>

        {/* Metric 4: Total Live Billing */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-4 flex flex-col justify-between gap-2 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[9px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">Live Billing</span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-xl font-black text-gray-900 dark:text-white tracking-tight leading-none">
              {formatLKR(totalPendingBilling)}
            </p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2">Unpaid session carts</p>
          </div>
        </div>

      </div>

      {/* Main Responsive Grid Layout for Dining Tables */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest select-none">
          Live Restaurant Floor Grid
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-6">
          {tables.map((table) => {
            const isOccupied = table.status === 'occupied';
            const isExpanded = !!expandedTables[table.id];

            return (
              <div
                key={table.id}
                className={`rounded-2xl border transition-all duration-300 flex flex-col h-fit overflow-hidden bg-white dark:bg-[#0a0a0a]
                  ${isOccupied
                    ? 'border-primary/30 dark:border-primary/40 shadow-[0_4px_25px_rgba(255,85,0,0.06)]'
                    : 'border-gray-250/60 dark:border-gray-850/80 shadow-sm hover:border-gray-300 dark:hover:border-neutral-700'
                  }
                `}
              >
                {/* Table Header Details Panel */}
                <div className={`p-4 flex items-center justify-between border-b transition-colors
                  ${isOccupied 
                    ? 'bg-primary/[0.02] border-primary/10' 
                    : 'bg-gray-50/40 border-gray-100 dark:bg-neutral-900/10 dark:border-gray-900'
                  }
                `}>
                  <div className="space-y-0.5">
                    <span className={`text-[10px] font-bold uppercase tracking-wider font-sans block
                      ${isOccupied ? 'text-primary' : 'text-gray-400 dark:text-neutral-500'}
                    `}>
                      DineAI layout
                    </span>
                    <h4 className="text-base font-sans font-extrabold text-gray-900 dark:text-white">
                      {table.number}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Status Badge Tag */}
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-sans font-black uppercase tracking-wider flex items-center gap-1.5 border
                      ${isOccupied
                        ? 'bg-primary/10 text-primary border-primary/20'
                        : 'bg-gray-150/80 text-gray-500 border-gray-200 dark:bg-neutral-800/40 dark:text-neutral-400 dark:border-gray-800'
                      }
                    `}>
                      <span className={`w-1.5 h-1.5 rounded-full
                        ${isOccupied ? 'bg-primary animate-pulse' : 'bg-gray-400 dark:bg-neutral-600'}
                      `} />
                      {table.status}
                    </span>

                    {/* Trash Delete Action (for free tables only) */}
                    {!isOccupied && (
                      <button
                        onClick={() => setConfirmDeleteTable({ tableId: table.id, tableNumber: table.number })}
                        className="p-2 rounded-xl text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all cursor-pointer"
                        title="Delete available table"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Table Summary Info */}
                <div className="p-4 flex flex-col gap-3">
                  {isOccupied ? (
                    <div className="grid grid-cols-2 gap-3 text-xs font-sans">
                      <div className="space-y-0.5 bg-gray-50/50 dark:bg-neutral-900/40 p-3 rounded-xl border border-gray-100 dark:border-gray-900">
                        <span className="text-[10px] text-gray-400 dark:text-neutral-500 font-bold block uppercase tracking-wider">
                          Active Guests
                        </span>
                        <div className="flex items-center gap-1.5 text-gray-800 dark:text-neutral-200 font-extrabold mt-1">
                          <Users className="w-3.5 h-3.5 text-gray-400" />
                          <span>{table.guestsCount} Pax</span>
                        </div>
                      </div>

                      <div className="space-y-0.5 bg-gray-50/50 dark:bg-neutral-900/40 p-3 rounded-xl border border-gray-100 dark:border-gray-900">
                        <span className="text-[10px] text-gray-400 dark:text-neutral-500 font-bold block uppercase tracking-wider">
                          Session Duration
                        </span>
                        <div className="flex items-center gap-1.5 text-gray-800 dark:text-neutral-200 font-extrabold mt-1">
                          <Clock className={`w-3.5 h-3.5 ${table.minutesElapsed > 120 ? 'text-amber-500' : 'text-gray-400'}`} />
                          <span className={table.minutesElapsed > 120 ? 'text-amber-600 font-semibold dark:text-amber-500' : ''}>
                            {table.timeElapsed}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-2.5 flex items-center justify-center text-center">
                      <p className="text-xs text-gray-400 dark:text-neutral-500 font-sans italic">
                        Table is available. Awaiting guest QR login.
                      </p>
                    </div>
                  )}

                  {/* Pricing / Billing Summary Row */}
                  <div className={`flex items-center justify-between pt-4 border-t
                    ${isOccupied ? 'border-primary/10' : 'border-gray-100 dark:border-gray-900'}
                  `}>
                    <span className="text-[10px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                      Current Bill
                    </span>
                    <span className={`text-base font-black font-sans tracking-tight
                      ${isOccupied ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-neutral-500'}
                    `}>
                      {formatLKR(table.billAmount)}
                    </span>
                  </div>

                  {/* Occupied Actions - Toggle Breakdown Accordion */}
                  {isOccupied && (
                    <button
                      onClick={() => toggleExpandTable(table.id)}
                      className={`w-full py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all duration-200 select-none
                        ${isExpanded 
                          ? 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-neutral-900 dark:border-gray-800 dark:text-neutral-300' 
                          : 'bg-white border-gray-200 text-primary hover:border-primary/30 dark:bg-black dark:border-gray-800'
                        }
                      `}
                    >
                      <span>{isExpanded ? 'Hide Details' : 'View Guest & Orders'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>

                {/* Collapsible Session Detailed Panel */}
                {isOccupied && isExpanded && (
                  <div className="border-t border-gray-100 dark:border-gray-900 bg-gray-50/[0.15] dark:bg-neutral-900/[0.05] p-5 space-y-5 animate-in slide-in-from-top-4 duration-200">
                    
                    {/* Active Guests List */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                        Connected Guests
                      </span>
                      {table.guestsList.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {table.guestsList.map((nickname, idx) => (
                            <span 
                              key={idx}
                              className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[10px] font-sans font-extrabold text-gray-700 dark:bg-black dark:border-gray-800 dark:text-neutral-300 select-none"
                            >
                              👤 {nickname}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-gray-400 dark:text-neutral-500 italic font-sans">
                          No nicknames submitted. Connected anonymously.
                        </p>
                      )}
                    </div>

                    {/* Active Orders List */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest block">
                        Session Order breakdown
                      </span>
                      {table.orders.length > 0 ? (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-none">
                          {table.orders.map((item) => (
                            <div 
                              key={item.id}
                              className="flex items-center justify-between bg-white dark:bg-black border border-gray-100 dark:border-gray-900 p-2.5 rounded-xl"
                            >
                              <div className="min-w-0 pr-2">
                                <span className="text-xs font-sans font-bold text-gray-900 dark:text-white block truncate">
                                  {item.name}
                                </span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] font-bold text-gray-450 dark:text-neutral-500 font-mono">
                                    {item.quantity} x {formatLKR(item.price)}
                                  </span>

                                  {/* Item Status Tag */}
                                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-sans font-black uppercase tracking-wider
                                    ${item.status === 'served'
                                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-450'
                                      : item.status === 'ordered'
                                      ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-450'
                                      : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-450'
                                    }
                                  `}>
                                    {item.status === 'served' ? 'Served' : item.status === 'ordered' ? 'Kitchen' : 'In Cart'}
                                  </span>
                                </div>
                              </div>
                              <span className="text-xs font-mono font-bold text-gray-900 dark:text-white shrink-0">
                                {formatLKR(item.subtotal)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-6 text-center bg-white dark:bg-black border border-dashed border-gray-250 dark:border-neutral-800 rounded-xl">
                          <UtensilsCrossed className="w-5 h-5 text-gray-300 dark:text-neutral-750 mb-1" />
                          <p className="text-[10px] text-gray-400 dark:text-neutral-500 font-sans italic">
                            No dishes added to order list yet.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Finalize Session / Checkout button */}
                    <div className="pt-2">
                      <button
                        onClick={() => setConfirmClearSession({
                          tableId: table.id,
                          sessionId: table.activeSessionId || '',
                          tableNumber: table.number
                        })}
                        className="w-full h-10 rounded-xl border border-rose-600/30 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/10 hover:border-rose-600 text-xs font-sans font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Finalize & Clear Table
                      </button>
                    </div>

                  </div>
                )}

              </div>
            );
          })}
        </div>
      </div>

      {/* Add New Table Modal Dialog */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0c0c0c] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-900 pb-3">
              <h3 className="text-base font-syne font-extrabold text-gray-900 dark:text-white tracking-tight">
                Add New Dining Table
              </h3>
              <button 
                onClick={() => {
                  setIsAddModalOpen(false);
                  setNewTableNum('');
                  setModalError(null);
                }}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-900 text-gray-400 hover:text-gray-600 dark:text-neutral-500 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTableSubmit} className="space-y-4 font-sans">
              <div className="space-y-1.5">
                <label className="text-[10px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest">
                  Table Code / Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 07, T08, VIP-1"
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  disabled={modalLoading}
                  required
                  className="bg-gray-50 border border-gray-200 dark:bg-neutral-900 dark:border-gray-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors w-full font-sans"
                />
                {modalError && (
                  <span className="text-[10px] text-rose-500 font-bold block pt-0.5">
                    ⚠️ {modalError}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-900">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setNewTableNum('');
                    setModalError(null);
                  }}
                  disabled={modalLoading}
                  className="h-10 px-4 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 text-xs font-bold cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading || !newTableNum.trim()}
                  className="h-10 px-5 rounded-xl bg-primary hover:bg-[#FF6611] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer shadow-md shadow-primary/15 transition-all flex items-center justify-center gap-1.5"
                >
                  {modalLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalLoading ? 'Saving...' : 'Add Table'}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
