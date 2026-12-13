export function ReadingProgressBar({ value }: { value: number }) {
  const width = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5">
      <div className="h-full bg-primary/60" style={{ width: `${width}%` }} />
    </div>
  )
}