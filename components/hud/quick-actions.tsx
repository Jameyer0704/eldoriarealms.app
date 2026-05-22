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
    label: "Search", 
    action: "I search the area for treasure, items, or hidden things",
    icon: Search,
  },
  { 
    label: "Talk", 
    action: "I approach and speak with the nearest person",
    icon: MessageSquare,
  },
  { 
    label: "Rest", 
    action: "I take a short rest to recover my strength",
    icon: Coffee,
  },
  { 
    label: "Continue", 
    action: "I proceed forward cautiously, staying alert",
    icon: ArrowRight,
  },
]

const COMBAT_ACTIONS = [
  { 
    label: "Attack!", 
    action: "I attack the enemy with my weapon!",
    icon: Swords,
    variant: "destructive" as const,
  },
  { 
    label: "Defend", 
    action: "I take a defensive stance and prepare to block",
    icon: Shield,
  },
  { 
    label: "Dodge", 
    action: "I attempt to dodge incoming attacks",
    icon: Wind,
  },
  { 
    label: "Potion", 
    action: "I drink a healing potion from my inventory",
    icon: FlaskRound,
    variant: "secondary" as const,
  },
  { 
    label: "Flee", 
    action: "I attempt to flee from combat!",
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
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
          Quick Actions
        </span>
        {inCombat && (
          <Badge variant="destructive" className="text-[9px] animate-pulse">
            Combat
          </Badge>
        )}
      </div>
      
      <div className="flex flex-wrap gap-1.5">
        {actions.map((action) => {
          const Icon = action.icon
          const variant = 'variant' in action ? action.variant : "outline"
          
          return (
            <Button
              key={action.label}
              variant={variant}
              size="sm"
              onClick={() => onAction(action.action)}
              disabled={isLoading}
              className={cn(
                "h-8 text-xs gap-1.5",
                variant === "outline" && "bg-muted/30 hover:bg-muted/50 border-border",
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {action.label}
            </Button>
          )
        })}
      </div>
    </div>
  )
}
