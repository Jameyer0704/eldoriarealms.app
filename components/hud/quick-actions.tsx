"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  Eye,
  Search,
  MessageSquare,
  Coffee,
  ArrowRight,
  Swords,
  Shield,
  Wind,
  FlaskRound,
  LogOut,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import type { VariantProps } from "class-variance-authority"
import {
  COMBAT_QUICK_ACTIONS,
  EXPLORATION_QUICK_ACTIONS,
} from "@/lib/game/quick-actions"

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>

interface QuickActionsProps {
  onAction: (action: string) => void
  isLoading?: boolean
  inCombat?: boolean
  className?: string
}

const EXPLORATION_ICONS = {
  look: Eye,
  search: Search,
  talk: MessageSquare,
  rest: Coffee,
  advance: ArrowRight,
} as const

const COMBAT_ICONS = {
  attack: Swords,
  defend: Shield,
  dodge: Wind,
  heal: FlaskRound,
  flee: LogOut,
} as const

export function QuickActions({
  onAction,
  isLoading = false,
  inCombat = false,
  className,
}: QuickActionsProps) {
  const actions = inCombat
    ? COMBAT_QUICK_ACTIONS.map((action) => ({
        ...action,
        icon: COMBAT_ICONS[action.id as keyof typeof COMBAT_ICONS],
        variant: action.id === "attack" ? ("destructive" as const) : action.id === "heal" ? ("secondary" as const) : undefined,
      }))
    : EXPLORATION_QUICK_ACTIONS.map((action) => ({
        ...action,
        icon: EXPLORATION_ICONS[action.id as keyof typeof EXPLORATION_ICONS],
      }))

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">
          Quick Actions
        </span>
        {inCombat && (
          <Badge variant="destructive" className="text-[9px] h-4 px-1.5 animate-pulse">
            <Swords className="size-2.5 mr-1" />
            Combat
          </Badge>
        )}
      </div>

      {/* Horizontally scrollable on mobile */}
      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <div className="flex gap-2 pb-1 w-max min-w-full">
          {actions.map((action) => {
            const Icon = action.icon
            const variant: ButtonVariant =
              ("variant" in action && action.variant ? action.variant : "outline") as ButtonVariant

            return (
              <Button
                key={action.label}
                variant={variant}
                size="sm"
                onClick={() => onAction(action.phrase)}
                disabled={isLoading}
                className={cn(
                  "shrink-0 min-h-11 h-11 text-xs gap-1.5 px-3 min-w-[80px]",
                  variant === "outline" && "bg-muted/40 hover:bg-muted/70 border-border",
                  variant === "destructive" && "font-semibold",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                {action.label}
              </Button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
