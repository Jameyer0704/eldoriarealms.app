import { Skeleton } from "@/components/ui/skeleton"

export function NarrationSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="mx-auto max-w-3xl space-y-3 p-4">
      <p className="text-sm text-primary">{label}</p>
      <div aria-hidden="true" className="space-y-2">
        <Skeleton className="h-3 w-full bg-primary/15 motion-reduce:animate-none" />
        <Skeleton className="h-3 w-5/6 bg-primary/15 motion-reduce:animate-none" />
        <Skeleton className="h-3 w-2/3 bg-primary/15 motion-reduce:animate-none" />
      </div>
    </div>
  )
}
