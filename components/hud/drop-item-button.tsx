"use client"

import type { InventoryItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog"

export function DropItemButton({
  item,
  onDrop,
}: {
  item: InventoryItem
  onDrop: (id: string) => void
}) {
  const label = item.quantity > 1 ? `Drop all ${item.quantity}` : "Drop item"
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 text-sm text-destructive"
          aria-label={`Drop ${item.item_name}`}
        >
          Drop
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">Drop {item.item_name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {item.quantity > 1
              ? `This removes the entire stack of ${item.quantity} from your inventory.`
              : "This removes the item from your inventory."}{" "}
            This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">Keep item</AlertDialogCancel>
          <AlertDialogAction className="min-h-11" onClick={() => onDrop(item.id)}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
