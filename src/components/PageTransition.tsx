'use client';

import { AnimatePresence } from 'framer-motion';

/**
 * PageTransition — persistent AnimatePresence shell.
 *
 * Must be placed in a layout.tsx (which persists across navigations) so that
 * AnimatePresence can observe both the old child unmounting and the new child
 * mounting simultaneously, enabling the exit animation to run.
 *
 * The actual motion.div with initial/animate/exit lives in template.tsx, which
 * remounts on every navigation and acts as the keyed child AnimatePresence tracks.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {children}
    </AnimatePresence>
  );
}
