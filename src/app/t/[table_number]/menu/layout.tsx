/**
 * menu/layout.tsx
 *
 * Persistent layout for /menu and /menu/[item_id].
 * No Framer Motion wrappers here — zero JS-blocking on navigation.
 * The dark back-wall background is enforced at the CSS layer via
 * [data-theme="obsidian"] in globals.css.
 */
export default function MenuLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-grow flex flex-col w-full h-full" style={{ background: '#0B0D12' }}>
      {children}
    </div>
  );
}
