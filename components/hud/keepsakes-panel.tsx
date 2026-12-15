"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Gem, Sparkles } from "lucide-react"
import {
  keepsakePackById,
  parseBillingEntitlementsFromConditions,
  type KeepsakePackId,
} from "@/lib/billing/cosmetics"
import { cn } from "@/lib/utils"

const PACK_LABELS: Partial<Record<KeepsakePackId, string>> = {
  portrait_styles: "Portrait styles",
  journal_themes: "Journal themes",
  hero_outfits: "Hero outfits",
  keepsake_bundle: "Keepsake bundle",
}

function labelForPack(id: KeepsakePackId): string {
  return PACK_LABELS[id] ?? keepsakePackById(id)?.name ?? id.replace(/_/g, " ")
}

export function KeepsakesPanel({
  conditions,
  className,
}: {
  conditions: string[] | undefined
  className?: string
}) {
  const { ownedCosmetics } = parseBillingEntitlementsFromConditions(conditions)
  const owned = ownedCosmetics.filter((id) => keepsakePackById(id) || id === "keepsake_bundle")

  return (
    <Card className={cn("bg-card border-border min-w-0", className)} id="keepsakes-bag">
      <CardHeader className="pb-2 pt-3 px-3">
        <CardTitle className="text-sm text-foreground flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 min-w-0">
            <Gem className="w-4 h-4 text-accent shrink-0" />
            <span className="truncate">Keepsakes</span>
          </span>
          <Button variant="ghost" size="sm" className="min-h-11 shrink-0 text-xs" asChild>
            <Link href="/pricing#keepsakes">Shop</Link>
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-2">
        <p className="text-xs text-muted-foreground leading-relaxed">
          Cosmetic portrait, journal, and hero accents. No random loot and no extra story turns.
        </p>
        {owned.length === 0 ? (
          <div className="text-center py-4 rounded-lg border border-dashed border-border/80">
            <Sparkles className="w-7 h-7 mx-auto text-muted-foreground/40 mb-2" />
            <p className="text-xs text-muted-foreground mb-3">No keepsake packs yet</p>
            <Button variant="outline" className="min-h-11 w-full" asChild>
              <Link href="/pricing#keepsakes">Browse keepsake packs</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {owned.map((id) => (
              <li
                key={id}
                className="flex min-h-11 items-center gap-2 rounded-lg border border-border/80 bg-muted/20 px-3 text-sm"
              >
                <Sparkles className="size-4 text-primary shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{labelForPack(id)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}