"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

type ParticleVariant = "embers" | "petals" | "motes"

interface AmbientParticlesProps {
  variant?: ParticleVariant
  className?: string
  density?: number
}

export function AmbientParticles({ variant = "motes", className, density = 12 }: AmbientParticlesProps) {
  const reduced = useReducedMotion()
  if (reduced) return null

  const count = Math.min(24, Math.max(6, density))
  const items = Array.from({ length: count }, (_, i) => i)

  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {items.map((i) => (
        <span
          key={i}
          className={cn(
            "absolute rounded-full opacity-40 motion-particle",
            variant === "embers" && "bg-primary/70 size-1 shadow-[0_0_6px_oklch(0.76_0.11_45/0.8)]",
            variant === "petals" && "bg-chart-5/50 size-1.5 rotate-45",
            variant === "motes" && "bg-gold-bright/30 size-1",
          )}
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            animationDelay: `${(i % 7) * 0.7}s`,
            animationDuration: `${6 + (i % 5)}s`,
          }}
        />
      ))}
    </div>
  )
}