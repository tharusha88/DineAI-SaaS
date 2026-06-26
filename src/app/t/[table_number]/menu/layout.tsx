import PageTransition from '@/components/PageTransition';

/**
 * menu/layout.tsx
 *
 * This layout is PERSISTENT — it does not remount when navigating between
 * /menu and /menu/[item_id]. That's exactly what we need: AnimatePresence
 * (inside PageTransition) must stay alive across route changes so it can
 * track the old template.tsx unmounting and the new one mounting.
 *
 * The actual entrance/exit motion.div lives in template.tsx which remounts
 * on every navigation, acting as the keyed child AnimatePresence observes.
 */
export default function MenuLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageTransition>
      {children}
    </PageTransition>
  );
}
