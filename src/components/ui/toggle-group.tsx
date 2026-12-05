"use client";

/** Multi-select as a row of toggle chips: faster to scan than a listbox for ten options. */
export function ToggleGroup({
  options,
  value,
  onChange,
}: {
  options: readonly string[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const on = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== opt) : [...value, opt])}
            className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
              on ? "border-accent bg-accent-soft text-accent" : "border-line-strong bg-panel text-muted hover:border-faint hover:text-ink"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
