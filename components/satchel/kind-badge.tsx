import { KIND_LABELS, type ItemKind } from "@/lib/content/story-items"
import { cn } from "@/lib/utils"
import styles from "./satchel-items.module.css"

function kindClass(kind: ItemKind): string {
  switch (kind) {
    case "gift":
      return styles.kindGift
    case "keepsake":
      return styles.kindKeepsake
    case "gear":
      return styles.kindGear
    case "consumable":
      return styles.kindConsumable
    case "relic":
      return styles.kindRelic
    default:
      return styles.kindGift
  }
}

export function KindBadge({
  kind,
  className,
}: {
  kind: ItemKind
  className?: string
}) {
  const label = KIND_LABELS[kind]
  const short = label.length > 10 ? `${label.slice(0, 9)}…` : label
  return (
    <span className={cn(styles.kindBadge, kindClass(kind), className)}>
      {short}
    </span>
  )
}