/**
 * menu/template.tsx
 *
 * Next.js re-creates this component on EVERY navigation within /menu.
 * Previously this used framer-motion which blocked rendering.
 *
 * Now it is a zero-JS, pure CSS fade-in via the `menu-page-enter`
 * keyframe defined in globals.css. The browser compositor handles it
 * entirely — no hydration stall, no render-blocking JS.
 */
export default function MenuTemplate({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="menu-page-enter flex-grow flex flex-col w-full h-full relative overflow-hidden"
      style={{ background: '#0B0D12' }}
    >
      {children}
    </div>
  );
}
