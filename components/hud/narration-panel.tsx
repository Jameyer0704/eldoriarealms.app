"use client"

import type { GameEvent, DiceRoll } from "@/lib/types"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { 
  Sparkles, 
  User, 
  Swords, 
  Dice6, 
  Info,
  ChevronRight,
} from "lucide-react"
import { forwardRef } from "react"

interface NarrationPanelProps {
  events: GameEvent[]
  isLoading?: boolean
  className?: string
}

const EVENT_TYPE_CONFIG: Record<string, { icon: typeof Sparkles; color: string; label: string }> = {
  narration: { icon: Sparkles, color: "text-primary", label: "Story" },
  player_action: { icon: User, color: "text-chart-5", label: "Action" },
  combat: { icon: Swords, color: "text-destructive", label: "Combat" },
  dice_roll: { icon: Dice6, color: "text-chart-3", label: "Roll" },
  system: { icon: Info, color: "text-muted-foreground", label: "System" },
}

export const NarrationPanel = forwardRef<HTMLDivElement, NarrationPanelProps>(
  function NarrationPanel({ events, isLoading, className }, ref) {
    return (
      <ScrollArea className={cn("h-full", className)} ref={ref}>
        <div className="space-y-4 p-4">
          {events.length === 0 && !isLoading && (
            <div className="text-center py-12">
              <Sparkles className="w-10 h-10 mx-auto text-primary/50 mb-3" />
              <p className="text-muted-foreground">Your adventure awaits...</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                The story will appear here
              </p>
            </div>
          )}

          {events.map((event, index) => (
            <EventMessage 
              key={event.id} 
              event={event} 
              isLatest={index === events.length - 1}
            />
          ))}

          {isLoading && (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary animate-spin" />
              </div>
              <div className="flex-1">
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    )
  }
)

function EventMessage({ event, isLatest }: { event: GameEvent; isLatest: boolean }) {
  const config = EVENT_TYPE_CONFIG[event.event_type] || EVENT_TYPE_CONFIG.system
  const Icon = config.icon

  // Parse message for special formatting
  const formattedMessage = formatNarration(event.message)

  return (
    <div className={cn(
      "group transition-colors rounded-lg",
      isLatest && "animate-in fade-in slide-in-from-bottom duration-500",
    )}>
      {/* Event type indicator */}
      <div className="flex items-center gap-2 mb-2">
        <div className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center",
          event.event_type === "narration" && "bg-primary/10",
          event.event_type === "player_action" && "bg-chart-5/10",
          event.event_type === "combat" && "bg-destructive/10",
          event.event_type === "dice_roll" && "bg-chart-3/10",
          event.event_type === "system" && "bg-muted",
        )}>
          <Icon className={cn("w-3.5 h-3.5", config.color)} />
        </div>
        <Badge variant="outline" className="text-[9px] border-border">
          {config.label}
        </Badge>
        <span className="text-[10px] text-muted-foreground ml-auto">
          {formatTime(event.created_at)}
        </span>
      </div>

      {/* Message content */}
      <div className={cn(
        "pl-8 text-sm leading-relaxed",
        event.event_type === "narration" && "text-foreground narration-text",
        event.event_type === "player_action" && "text-chart-5 italic",
        event.event_type === "combat" && "text-destructive font-medium",
        event.event_type === "system" && "text-muted-foreground text-xs",
      )}>
        {formattedMessage}
      </div>

      {/* Dice roll display */}
      {event.dice_data && (
        <div className="pl-8 mt-2">
          <DiceRollDisplay roll={event.dice_data} />
        </div>
      )}
    </div>
  )
}

function DiceRollDisplay({ roll }: { roll: DiceRoll }) {
  const isSuccess = roll.success === true
  const isFail = roll.success === false
  const isCrit = roll.results.includes(20) && roll.dice.includes("d20")
  const isCritFail = roll.results.every(r => r === 1) && roll.dice.includes("d20")

  return (
    <div className={cn(
      "inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs",
      "bg-chart-3/10 border border-chart-3/20",
      isSuccess && "bg-accent/10 border-accent/20",
      isFail && "bg-destructive/10 border-destructive/20",
    )}>
      <Dice6 className="w-3.5 h-3.5 text-chart-3" />
      <span className="text-muted-foreground">{roll.dice}:</span>
      <span className="font-mono font-bold text-foreground">
        [{roll.results.join(", ")}]
        {roll.modifier !== undefined && roll.modifier !== 0 && (
          <span className="text-muted-foreground">
            {roll.modifier > 0 ? ` + ${roll.modifier}` : ` - ${Math.abs(roll.modifier)}`}
          </span>
        )}
        {" = "}
        <span className={cn(
          isCrit && "text-primary",
          isCritFail && "text-destructive",
        )}>
          {roll.total}
        </span>
      </span>
      {roll.purpose && (
        <span className="text-muted-foreground">({roll.purpose})</span>
      )}
      {roll.dc && (
        <Badge variant={isSuccess ? "default" : "destructive"} className="text-[9px]">
          DC {roll.dc}
        </Badge>
      )}
      {isCrit && (
        <Badge variant="default" className="text-[9px] bg-primary">
          CRITICAL!
        </Badge>
      )}
    </div>
  )
}

function formatNarration(text: string): React.ReactNode {
  // Split by paragraphs
  const paragraphs = text.split(/\n\n+/)
  
  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, i) => {
        // Handle dialogue (text in quotes)
        const formatted = paragraph
          .split(/(".*?")/)
          .map((part, j) => {
            if (part.startsWith('"') && part.endsWith('"')) {
              return <span key={j} className="text-primary font-medium">{part}</span>
            }
            return part
          })

        return (
          <p key={i} className="text-foreground">
            {formatted}
          </p>
        )
      })}
    </div>
  )
}

function formatTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}
