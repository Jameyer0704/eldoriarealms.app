import { Skeleton } from "@/components/ui/skeleton"

/**
 * Suspense fallback for the account route. The page fetches the user's tier,
 * quota, subscription, and identity rows; this skeleton mirrors the final
 * layout so the shell paints instantly instead of a blank screen.
 */
export default function AccountLoading() {
  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-xl mx-auto px-4 py-8 space-y-6">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32 rounded-md" />
        </div>

        {/* Title block */}
        <div className="flex flex-col items-center gap-2">
          <Skeleton className="h-3 w-24 rounded-full" />
          <Skeleton className="h-8 w-48 rounded-md" />
          <Skeleton className="h-4 w-40 rounded-full" />
        </div>

        <div className="divider-ornate w-32 mx-auto" />

        {/* Panels */}
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel-ornate p-5 space-y-3">
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-5 w-full rounded-md" />
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-8 flex-1 rounded-md" />
              <Skeleton className="h-8 flex-1 rounded-md" />
            </div>
          </div>
        ))}

        <span className="sr-only" role="status" aria-live="polite">
          Loading your account…
        </span>
      </div>
    </div>
  )
}
