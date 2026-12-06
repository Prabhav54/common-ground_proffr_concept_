import { hueFor } from "./index";

/**
 * Profile cover: a soft dot grid tinted with the company's colour and the
 * company name set large and faint. No stock photos, and every company gets its own.
 */
export function Cover({ name, caption }: { name: string; caption?: string }) {
  const hue = hueFor(name);
  return (
    <div
      className="relative h-36 overflow-hidden border-b border-line"
      style={{
        backgroundColor: `hsl(${hue} 45% 96%)`,
        backgroundImage: `radial-gradient(hsl(${hue} 35% 70% / 0.55) 1px, transparent 1.2px)`,
        backgroundSize: "14px 14px",
      }}
    >
      <div
        className="pointer-events-none absolute -bottom-5 right-6 select-none whitespace-nowrap font-display text-[104px] leading-none"
        style={{ color: `hsl(${hue} 45% 45% / 0.13)` }}
        aria-hidden
      >
        {name}
      </div>
      {caption && (
        <div className="absolute right-5 top-4 rounded-md border border-line bg-card/90 px-2 py-1 font-mono text-[11px] text-muted shadow-card">
          {caption}
        </div>
      )}
    </div>
  );
}
