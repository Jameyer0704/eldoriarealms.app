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

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>

interface QuickActionsProps {
  onAction: (action: string) => void
  isLoading?: boolean
  inCombat?: boolean
  className?: string
}

const EXPLORATION_ACTIONS = [
  {
    label: "Look around",
    action: "I look around and observe my surroundings carefully",
    icon: Eye,
  },
  {
    label: "Search area",
    action: "I search the area thoroughly for treasure, items, or anything hidden",
    icon: Search,
  },
  {
    label: "Talk",
    action: "I approach the nearest person and strike up a conversation",
    icon: MessageSquare,
  },
  {
    label: "Rest",
    action: "I take a short rest to recover strength",
    icon: Coffee,
  },
  {
    label: "Advance",
    action: "I move forward cautiously, staying alert for danger",
    icon: ArrowRight,
  },
]

const COMBAT_ACTIONS = [
  {
    label: "Attack!",
    action: "I attack the nearest enemy with my weapon!",
    icon: Swords,
    variant: "destructive" as const,
  },
  {
    label: "Defend",
    action: "I take a defensive stance to reduce incoming damage",
    icon: Shield,
  },
  {
    label: "Dodge",
    action: "I use my action to dodge, making attack rolls against me have disadvantage",
    icon: Wind,
  },
  {
    label: "Heal",
    action: "I drink a healing potion to restore hit points",
    icon: FlaskRound,
    variant: "secondary" as const,
  },
  {
    label: "Flee!",
    action: "I disengage and attempt to flee from combat!",
    icon: LogOut,
  },
]

export function QuickActions({
  onAction,
  isLoading = false,
  inCombat = false,
  className,
}: QuickActionsProps) {
  const actions = inCombat ? COMBAT_ACTIONS : EXPLORATION_ACTIONS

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
                onClick={() => onAction(action.action)}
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
