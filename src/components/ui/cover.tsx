import { hueFor } from "./index";

/**
 * Profile cover: a dot grid tinted with the company's colour and the company
 * name set large and faint. No stock photos, and every company gets its own.
 */
export function Cover({ name, caption }: { name: string; caption?: string }) {
  const hue = hueFor(name);
  return (
    <div
      className="relative h-40 overflow-hidden border-b border-line"
      style={{
        backgroundColor: `hsl(${hue} 35% 9%)`,
        backgroundImage: `radial-gradient(hsl(${hue} 60% 40% / 0.45) 1px, transparent 1.2px)`,
        backgroundSize: "14px 14px",
      }}
    >
      <div
        className="pointer-events-none absolute -bottom-6 right-6 select-none whitespace-nowrap text-[96px] font-black leading-none tracking-tighter"
        style={{ color: `hsl(${hue} 60% 60% / 0.12)` }}
        aria-hidden
      >
        {name}
      </div>
      {caption && (
        <div className="absolute right-5 top-4 rounded-md border border-white/10 bg-black/40 px-2 py-1 font-mono text-[11px] text-white/70 backdrop-blur">
          {caption}
        </div>
      )}
    </div>
  );
}
