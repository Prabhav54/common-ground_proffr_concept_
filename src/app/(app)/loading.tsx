/** Shown while a working screen loads its data: the shape of a list, not a spinner. */
export default function Loading() {
  return (
    <div className="flex h-screen flex-col" aria-busy aria-label="Loading">
      <div className="flex h-12 items-center gap-4 border-b border-line px-6">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-4 w-20" />
        <div className="skeleton h-4 w-24" />
      </div>
      <ul className="divide-y divide-line">
        {Array.from({ length: 9 }, (_, i) => (
          <li key={i} className="flex items-center gap-3 px-6 py-3.5" style={{ opacity: 1 - i * 0.09 }}>
            <div className="skeleton h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <div className="skeleton h-3.5 w-40" />
              <div className="skeleton h-3 w-64" />
            </div>
            <div className="skeleton h-3 w-14" />
          </li>
        ))}
      </ul>
    </div>
  );
}
