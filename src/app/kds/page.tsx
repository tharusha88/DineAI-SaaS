import { createServerClient } from '@/utils/supabase/server';
import { StartCookingButton, CompleteBatchButton, ElapsedTime, KDSRefresher, KDSNotificationCenter, ChefStatusBoard } from './KDSClientComponents';

export const dynamic = 'force-dynamic';

export default async function KDSPage() {
    const supabase = await createServerClient();

    // 1. Get logged in Chef and their routing configuration
    const { data: { user } } = await supabase.auth.getUser();
    let assignedCategories: string[] = [];
    let assignedItems: string[] = [];
    let chefName = 'Unassigned';
    let chefStaffId: string | null = null;
    
    if (user) {
        // Automatically make sure they are set to is_online = true when they load/refresh KDS
        await supabase
            .from('kitchen_staff')
            .update({ is_online: true })
            .eq('auth_id', user.id);

        const { data: staffData } = await supabase
            .from('kitchen_staff')
            .select('id, name, assigned_categories, assigned_items')
            .eq('auth_id', user.id)
            .single();
            
        if (staffData) {
            chefStaffId = staffData.id;
            chefName = staffData.name;
            assignedCategories = staffData.assigned_categories || [];
            assignedItems = staffData.assigned_items || [];
        }
    }

    // 2. Fetch all pending and cooking batches
    const { data: rawBatches, error } = await supabase
        .from('cooking_batches')
        .select(`
            id,
            item_id,
            total_quantity,
            chef_id,
            status,
            created_at,
            kitchen_staff ( name ),
            menu_items ( name, category )
        `)
        .in('status', ['pending', 'cooking'])
        .order('created_at', { ascending: true });

    // 3. Filter batches for this specific Chef
    const filteredBatches = (rawBatches || []).filter((batch: any) => {
        const itemId = batch.item_id;
        const category = Array.isArray(batch.menu_items) 
            ? batch.menu_items[0]?.category 
            : batch.menu_items?.category;

        // Check if current logged in chef is a Master Chef / Expo (has NO routing rules)
        const isMasterChef = assignedCategories.length === 0 && assignedItems.length === 0;

        if (isMasterChef) {
            // Master Chef / Expo sees EVERYTHING in the kitchen
            return true;
        }

        // For Station Chefs (who have routing rules like Beverages):
        // 1. If assigned directly to them, always show
        if (chefStaffId && batch.chef_id === chefStaffId) return true;

        // 2. Otherwise, check if it matches their assigned categories or items
        if (assignedItems.includes(itemId)) return true;
        if (category && assignedCategories.includes(category)) return true;

        // Otherwise, hide
        return false;
    });

    // 4. Split into columns
    const pendingBatches = filteredBatches.filter((b) => b.status === 'pending');
    const cookingBatches = filteredBatches.filter((b) => b.status === 'cooking');

    const getChefName = (staff: any) => {
        if (!staff) return 'Unassigned';
        if (Array.isArray(staff)) return staff[0]?.name || 'Unassigned';
        return staff.name || 'Unassigned';
    };

    const getItemName = (menuItem: any, itemId: string) => {
        if (!menuItem) return itemId;
        if (Array.isArray(menuItem)) return menuItem[0]?.name || itemId;
        return menuItem.name || itemId;
    };

    return (
        <div className="fixed inset-0 w-screen h-screen text-[#F7F5F2] flex flex-col font-sans selection:bg-[#B83A1B] selection:text-white z-[99999] max-w-none m-0 overflow-hidden">
            {/* Background Image with Cover & Position Center */}
            <div
                className="absolute inset-0 bg-cover bg-center z-0 pointer-events-none"
                style={{ backgroundImage: "url('/kitchen-bg.png')" }}
            />
            {/* Dark Overlay bg-black/35 */}
            <div className="absolute inset-0 bg-black/35 z-0 pointer-events-none" />

            {/* Scrollable Content Wrapper */}
            <div className="relative z-10 flex flex-col w-full h-full p-6 lg:p-8 overflow-y-auto">
                <KDSRefresher assignedCategories={assignedCategories} assignedItems={assignedItems} />
                <KDSNotificationCenter />

                {/* Header Section */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/40 pb-6 mb-8">
                    <div>
                        <div className="flex items-center gap-3">
                            <span className="relative flex h-3.5 w-3.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
                            </span>
                            <h1 className="text-xl md:text-2xl font-black tracking-tight text-zinc-100 uppercase">
                                Kitchen Display System
                            </h1>
                        </div>
                        <p className="text-zinc-300 text-sm mt-1">
                            Real-time multi-factor routing & cooking load balancer controller.
                        </p>
                    </div>

                    {/* Stats Summary */}
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="bg-[#0C0D10]/45 backdrop-blur-md border border-white/5 px-4 h-10 rounded-xl flex items-center gap-3 shadow-md">
                            <span className="text-zinc-400 text-[9px] uppercase tracking-widest font-black">Pending</span>
                            <span className="text-sm font-black font-mono text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.3)]">{pendingBatches.length} Batches</span>
                        </div>
                        <div className="bg-[#0C0D10]/45 backdrop-blur-md border border-white/5 px-4 h-10 rounded-xl flex items-center gap-3 shadow-md">
                            <span className="text-zinc-400 text-[9px] uppercase tracking-widest font-black">Active</span>
                            <span className="text-sm font-black font-mono text-[#f56e4e] drop-shadow-[0_0_8px_rgba(184,58,27,0.3)]">{cookingBatches.length} Batches</span>
                        </div>
                        <div className="bg-[#0C0D10]/45 backdrop-blur-md border border-white/5 px-4 h-10 rounded-xl flex items-center gap-3 shadow-md">
                            <span className="text-zinc-400 text-[9px] uppercase tracking-widest font-black">Total Load</span>
                            <span className="text-sm font-black font-mono text-zinc-200 drop-shadow-[0_0_8px_rgba(255,255,255,0.15)]">{filteredBatches.length} Batches</span>
                        </div>
                    </div>
                </header>

                {/* Chef Availability & Presence Status Board */}
                <ChefStatusBoard />

                {/* Main Kanban Board */}
                {error ? (
                    <div className="flex-1 flex flex-col items-center justify-center border border-red-900/40 rounded-2xl bg-red-950/20 backdrop-blur-md p-8 my-8 text-center shadow-2xl">
                        <svg className="w-12 h-12 text-red-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <h2 className="text-lg font-semibold text-red-400">Database Connection Error</h2>
                        <p className="text-zinc-400 text-sm mt-1 max-w-md">{error.message}</p>
                    </div>
                ) : (
                    <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1">
                        {/* Column 1: Pending Batches */}
                        <section className="flex flex-col bg-black/10 backdrop-blur-[2px] border border-white/10 rounded-2xl p-6 h-fit min-h-[500px] shadow-2xl">
                            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                                <div className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]"></span>
                                    <h2 className="text-lg font-black tracking-tight text-zinc-200 uppercase">
                                        PENDING BATCHES
                                    </h2>
                                </div>
                                <span className="bg-amber-950/45 text-amber-400 font-mono text-[10px] px-3 py-1 rounded-full border border-amber-800/30 font-bold uppercase tracking-widest">
                                    {pendingBatches.length} batches
                                </span>
                            </div>

                            <div className="flex flex-col gap-4">
                                {pendingBatches.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center text-center py-20 text-zinc-400">
                                        <svg className="w-10 h-10 text-white/60 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                                        </svg>
                                        <p className="text-sm font-semibold text-zinc-300">All clear. No pending aggregated orders.</p>
                                    </div>
                                ) : (
                                    pendingBatches.map((batch) => (
                                        <div
                                            key={batch.id}
                                            className="relative group bg-gradient-to-b from-zinc-900/90 to-zinc-950/95 backdrop-blur-xl border border-white/[0.05] hover:border-orange-500/30 rounded-xl p-4 shadow-[0_4px_24px_rgba(0,0,0,0.4)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.6)] hover:-translate-y-1 transition-all duration-400 ease-[cubic-bezier(0.25,1,0.5,1)] flex flex-col gap-3 overflow-hidden transform-gpu"
                                        >
                                            {/* Ambient background aura glow that appears on hover */}
                                            <div className="absolute -inset-px bg-gradient-to-b from-white/[0.08] to-transparent rounded-xl opacity-100 group-hover:opacity-0 transition-opacity duration-500 pointer-events-none" />
                                            <div className="absolute -inset-px bg-gradient-to-b from-orange-500/10 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <span className="text-[9px] text-zinc-500 font-mono tracking-wider uppercase font-bold leading-none">
                                                        Batch ID: {batch.id.slice(0, 8)}
                                                    </span>
                                                    <h3 className="text-base font-bold text-zinc-100 tracking-tight mt-1 leading-tight">
                                                        {getItemName(batch.menu_items, batch.item_id)}
                                                    </h3>
                                                </div>
                                                <div className="bg-[#B83A1B]/15 text-[#f56e4e] font-bold border border-[#B83A1B]/25 px-2.5 py-1 rounded-lg text-sm flex items-center gap-1.5 shadow-sm leading-none shrink-0">
                                                    <span className="text-[9px] font-extrabold text-[#f56e4e]/70 tracking-wider">QTY</span>
                                                    {batch.total_quantity}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between border-t border-zinc-800/40 pt-3 gap-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6.5 h-6.5 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-400 border border-zinc-700">
                                                        👨‍🍳
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] text-zinc-500 leading-none">Chef</span>
                                                        <span className="text-xs font-semibold text-zinc-300 mt-0.5 leading-none">
                                                            {getChefName(batch.kitchen_staff)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <ElapsedTime createdAt={batch.created_at} />
                                            </div>

                                            <div className="mt-1">
                                                <StartCookingButton batchId={batch.id} />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>

                        {/* Column 2: Active Preparation */}
                        <section className="flex flex-col bg-black/10 backdrop-blur-[2px] border border-white/10 rounded-2xl p-6 h-fit min-h-[500px] shadow-2xl">
                            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                                <div className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#B83A1B] shadow-[0_0_8px_rgba(184,58,27,0.8)]"></span>
                                    <h2 className="text-lg font-black tracking-tight text-zinc-200 uppercase">
                                        ACTIVE PREPARATION
                                    </h2>
                                </div>
                                <span className="bg-[#B83A1B]/25 text-[#f56e4e] font-mono text-[10px] px-3 py-1 rounded-full border border-[#B83A1B]/35 font-bold uppercase tracking-widest">
                                    {cookingBatches.length} cooking
                                </span>
                            </div>

                            <div className="flex flex-col gap-4">
                                {cookingBatches.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center text-center py-20 text-zinc-400">
                                        <svg className="w-10 h-10 text-white/60 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                                        </svg>
                                        <p className="text-sm font-semibold text-zinc-300">Kitchen station is idle. Start cooking pending orders.</p>
                                    </div>
                                ) : (
                                    cookingBatches.map((batch) => (
                                        <div
                                            key={batch.id}
                                            className="relative group bg-gradient-to-b from-zinc-900/90 to-zinc-950/95 backdrop-blur-xl border border-white/[0.05] hover:border-orange-500/30 rounded-xl p-4 shadow-[0_4px_24px_rgba(0,0,0,0.4)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.6)] hover:-translate-y-1 transition-all duration-400 ease-[cubic-bezier(0.25,1,0.5,1)] flex flex-col gap-3 overflow-hidden transform-gpu"
                                        >
                                            {/* Ambient background aura glow that appears on hover */}
                                            <div className="absolute -inset-px bg-gradient-to-b from-white/[0.08] to-transparent rounded-xl opacity-100 group-hover:opacity-0 transition-opacity duration-500 pointer-events-none" />
                                            <div className="absolute -inset-px bg-gradient-to-b from-orange-500/10 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <span className="text-[9px] text-[#f56e4e] font-mono tracking-wider uppercase flex items-center gap-1 font-bold leading-none">
                                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#B83A1B] animate-pulse shadow-[0_0_6px_#B83A1B]"></span>
                                                        Cooking Batch: {batch.id.slice(0, 8)}
                                                    </span>
                                                    <h3 className="text-base font-bold text-zinc-100 tracking-tight mt-1 leading-tight">
                                                        {getItemName(batch.menu_items, batch.item_id)}
                                                    </h3>
                                                </div>
                                                <div className="bg-[#B83A1B]/15 text-[#f56e4e] font-bold border border-[#B83A1B]/25 px-2.5 py-1 rounded-lg text-sm flex items-center gap-1.5 shadow-sm leading-none shrink-0">
                                                    <span className="text-[9px] font-extrabold text-[#f56e4e]/70 tracking-wider">QTY</span>
                                                    {batch.total_quantity}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between border-t border-zinc-800/40 pt-3 gap-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6.5 h-6.5 rounded-full bg-zinc-850 flex items-center justify-center text-[10px] text-zinc-300 border border-zinc-750">
                                                        👨‍🍳
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] text-zinc-500 leading-none">Chef</span>
                                                        <span className="text-xs font-semibold text-zinc-300 mt-0.5 leading-none">
                                                            {getChefName(batch.kitchen_staff)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <ElapsedTime createdAt={batch.created_at} />
                                            </div>

                                            <div className="mt-1">
                                                <CompleteBatchButton batchId={batch.id} chefId={batch.chef_id} />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>
                    </main>
                )}
            </div>
        </div>
    );
}
