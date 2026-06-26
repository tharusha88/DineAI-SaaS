'use client';

import { motion } from 'framer-motion';
import { usePathname } from 'next/navigation';

/**
 * menu/template.tsx
 *
 * Next.js re-creates this component on EVERY navigation within the /menu
 * route segment (including /menu → /menu/[item_id] and back).
 *
 * Because menu/layout.tsx persists and wraps this in <AnimatePresence>,
 * Framer Motion sees both the old instance (exiting) and the new instance
 * (entering) simultaneously — enabling mode="wait" crossfade transitions.
 *
 * Key contract:
 *   layout.tsx   → <AnimatePresence mode="wait">  (persistent, never remounts)
 *   template.tsx → <motion.div key={pathname}>    (remounts on every nav)
 */
export default function MenuTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <motion.div
      key={pathname}
      // Fill the phone-mockup container exactly as the original plain div did
      className="flex-grow flex flex-col w-full h-full relative overflow-hidden"
      // ── Entrance ────────────────────────────────────────────────────────────
      initial={{ opacity: 0, y: 15, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      // ── Exit: fast blur-out so the new page arrives promptly ─────────────
      exit={{ opacity: 0, y: -15, filter: 'blur(4px)', transition: { duration: 0.2, ease: 'easeIn' } }}
      // ── Entrance timing: Apple-style premium deceleration curve ──────────
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: 'opacity, transform, filter' }}
    >
      {children}
    </motion.div>
  );
}
