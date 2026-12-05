"use client";

import { Button, Input } from "./index";

type Column<T> = { key: keyof T & string; label: string; width?: string; placeholder?: string };

/**
 * Editable table for a list of small objects (education, experience,
 * projects). Empty optional cells are stored as undefined, not "".
 */
export function RowsEditor<T extends Record<string, string | undefined>>({
  columns,
  rows,
  onChange,
  blank,
  addLabel,
}: {
  columns: Column<T>[];
  rows: T[];
  onChange: (rows: T[]) => void;
  blank: T;
  addLabel: string;
}) {
  const update = (i: number, key: keyof T, value: string) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: value === "" ? undefined : value } : r)));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid gap-1.5 text-xs text-muted" style={{ gridTemplateColumns: `${columns.map((c) => c.width ?? "1fr").join(" ")} 28px` }}>
        {columns.map((c) => (
          <span key={c.key}>{c.label}</span>
        ))}
        <span />
      </div>
      {rows.map((row, i) => (
        <div key={i} className="grid items-center gap-1.5" style={{ gridTemplateColumns: `${columns.map((c) => c.width ?? "1fr").join(" ")} 28px` }}>
          {columns.map((c) => (
            <Input key={c.key} value={row[c.key] ?? ""} placeholder={c.placeholder} onChange={(e) => update(i, c.key, e.target.value)} aria-label={c.label} />
          ))}
          <button
            type="button"
            onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
            className="h-7 rounded-md text-faint hover:bg-bad-soft hover:text-bad"
            aria-label="Remove row"
          >
            ×
          </button>
        </div>
      ))}
      <div>
        <Button type="button" variant="ghost" onClick={() => onChange([...rows, blank])}>
          + {addLabel}
        </Button>
      </div>
    </div>
  );
}
