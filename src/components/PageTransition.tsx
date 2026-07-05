'use client';

import { AnimatePresence } from 'framer-motion';

/**
 * PageTransition — persistent AnimatePresence shell.
 *
 * Must be placed in a layout.tsx (which persists across navigations) so that
 * AnimatePresence can observe both the old child unmounting and the new child
 * mounting simultaneously, enabling the exit animation to run.
 *
 * The actual entrance/exit motion.div lives in template.tsx, which remounts
 * on every navigation and acts as the keyed child AnimatePresence observes.
 *
 * FIX: The outer wrapper enforces bg-[#0B0D12] so the dark 'back wall' is
 * always visible and never exposes the light root body background during
 * the transition gap between pages.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    // Dark back-wall: seals the gap so the light body never bleeds through
    <div className="relative flex-grow flex flex-col w-full h-full" style={{ background: '#0B0D12' }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {children}
      </AnimatePresence>
    </div>
  );
}
