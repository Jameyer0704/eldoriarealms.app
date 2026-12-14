import { US_PURCHASE_BLOCKED_MESSAGE } from "@/lib/billing/us-purchase"
import { cn } from "@/lib/utils"

export function UsPurchaseBlockedNotice({ className }: { className?: string }) {
  return (
    <p
      role="status"
      className={cn(
        "flex min-h-11 items-center text-base text-muted-foreground rounded-lg border border-border/70 bg-card/40 px-3",
        className,
      )}
    >
      {US_PURCHASE_BLOCKED_MESSAGE}
    </p>
  )
}