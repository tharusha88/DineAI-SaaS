/**
 * loading.tsx — Item Detail Skeleton
 *
 * Next.js renders this INSTANTLY the moment a food card Link is clicked,
 * while the server fetches Supabase data for page.tsx in the background.
 *
 * CRITICAL: Uses min-h-screen w-full so it renders correctly regardless
 * of the parent flex context. DO NOT use flex-grow-only sizing here.
 *
 * Structure mirrors ItemDetailClient exactly:
 *  - Floating nav bar (absolute overlay)
 *  - Hero image block (42vh)
 *  - Rounded content sheet: info card, description, meta tags, action bar, AI strip
 */
export default function ItemDetailLoading() {
  return (
    <div
      className="min-h-screen w-full flex flex-col antialiased relative overflow-hidden"
      style={{ background: '#0B0D12' }}
    >
      {/* ── Ambient glow ─────────────────────────────────────────── */}
      <div
        className="absolute top-[35vh] left-1/2 -translate-x-1/2 w-96 h-48 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(255,90,38,0.07) 0%, transparent 70%)' }}
      />

      {/* ── FLOATING NAV BAR ────────────────────────────────────── */}
      <header className="absolute top-0 left-0 right-0 z-30 px-5 pt-10 pb-4 flex items-center justify-between">
        <div
          className="w-10 h-10 rounded-2xl animate-pulse"
          style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.08)' }}
        />
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-2xl animate-pulse"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.08)' }}
          />
          <div
            className="w-10 h-10 rounded-2xl animate-pulse"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.08)' }}
          />
        </div>
      </header>

      {/* ── HERO IMAGE SKELETON ──────────────────────────────────── */}
      <div
        className="relative w-full shrink-0"
        style={{ height: '42vh', background: '#15171E' }}
      >
        {/* Pulse shimmer */}
        <div className="absolute inset-0 animate-pulse bg-white/[0.03]" />
        {/* Bottom fade — matches real hero gradient */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, transparent 40%, rgba(11,13,18,0.65) 75%, #0B0D12 100%)',
          }}
        />
      </div>

      {/* ── CONTENT SHEET ───────────────────────────────────────── */}
      <div
        className="flex-1 relative -mt-8 z-10 flex flex-col gap-5 pb-36"
        style={{ borderRadius: '2.5rem 2.5rem 0 0', background: '#0B0D12' }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/10" />
        </div>

        {/* ── INFO CARD ───────────────────────────────────────── */}
        <div className="px-5">
          <div
            className="w-full rounded-[24px] p-5 flex items-start gap-4"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {/* Circular thumbnail */}
            <div
              className="w-20 h-20 rounded-full shrink-0 animate-pulse"
              style={{ background: '#1C1F26', border: '2px solid rgba(255,255,255,0.07)' }}
            />
            {/* Text block */}
            <div className="flex-grow flex flex-col gap-3 pt-1">
              <div className="h-5 w-4/5 rounded-lg animate-pulse bg-white/5" />
              <div className="h-4 w-2/5 rounded-lg animate-pulse bg-white/5" />
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full animate-pulse bg-white/5" />
                <div className="h-3 w-28 rounded-lg animate-pulse bg-white/5" />
              </div>
            </div>
          </div>
        </div>

        {/* ── DESCRIPTION ─────────────────────────────────────── */}
        <div className="px-5 space-y-3">
          <div className="h-4 w-36 rounded-lg animate-pulse bg-white/5" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded-lg animate-pulse bg-white/5" />
            <div className="h-3 w-full rounded-lg animate-pulse bg-white/5" />
            <div className="h-3 w-3/5 rounded-lg animate-pulse bg-white/5" />
          </div>
        </div>

        {/* ── META TAGS ────────────────────────────────────────── */}
        <div className="px-5 flex gap-2 flex-wrap">
          {[88, 96, 80].map((w, i) => (
            <div
              key={i}
              className="h-8 rounded-full animate-pulse bg-white/5"
              style={{ width: w }}
            />
          ))}
        </div>

        {/* ── ACTION BAR ──────────────────────────────────────── */}
        <div className="px-5">
          <div className="flex items-center gap-2">
            {/* Quantity selector ghost */}
            <div className="h-9 w-24 rounded-full animate-pulse bg-white/5" />
            {/* Add to Cart ghost */}
            <div className="flex-1 h-9 rounded-full animate-pulse bg-white/5" />
            {/* Order Now ghost — warm orange tint */}
            <div
              className="flex-[1.2] h-9 rounded-full animate-pulse"
              style={{ background: 'rgba(255,90,38,0.15)' }}
            />
          </div>
        </div>

        {/* ── AI PAIRINGS STRIP ────────────────────────────────── */}
        <div className="space-y-3">
          <div className="px-5 h-4 w-44 rounded-lg animate-pulse bg-white/5" />
          <div className="flex gap-3 overflow-hidden px-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="shrink-0 w-[148px] h-[200px] rounded-2xl animate-pulse"
                style={{ background: '#15171E', border: '1px solid rgba(255,255,255,0.05)' }}
              />
            ))}
          </div>
        </div>

        {/* ── REVIEWS HEADER GHOST ─────────────────────────────── */}
        <div className="px-5 flex items-center justify-between pb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="h-4 w-20 rounded-lg animate-pulse bg-white/5" />
          <div className="h-6 w-16 rounded-lg animate-pulse bg-white/5" />
        </div>
      </div>
    </div>
  );
}
