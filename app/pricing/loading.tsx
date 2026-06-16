import { Skeleton } from "@/components/ui/skeleton"

/**
 * Suspense fallback for the pricing route. The page resolves the viewer's
 * current tier server-side; this skeleton mirrors the four-tier grid so the
 * layout doesn't jump when the real plans paint.
 */
export default function PricingLoading() {
  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-10">
        {/* Nav */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="h-8 w-40 rounded-md" />
        </div>

        {/* Header */}
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-3 w-32 rounded-full" />
          <Skeleton className="h-10 w-72 rounded-md" />
          <div className="divider-ornate w-40" />
          <Skeleton className="h-4 w-80 max-w-full rounded-full" />
        </div>

        {/* Tier grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="panel-ornate flex flex-col p-6 space-y-4">
              <Skeleton className="h-6 w-28 rounded-md" />
              <Skeleton className="h-3 w-full rounded-full" />
              <Skeleton className="h-10 w-32 rounded-md" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-full rounded-full" />
                <Skeleton className="h-4 w-5/6 rounded-full" />
                <Skeleton className="h-4 w-4/6 rounded-full" />
              </div>
              <Skeleton className="h-11 w-full rounded-md" />
            </div>
          ))}
        </div>

        <span className="sr-only" role="status" aria-live="polite">
          Loading plans…
        </span>
      </div>
    </div>
  )
}
