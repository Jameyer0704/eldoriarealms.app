"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cartoonHeroPlatePath } from "@/components/landing/cartoon-hero-paths"
import heroMotion from "@/components/landing/landing-hero.module.css"

export function landingTitleMotionClass(reducedMotion: boolean): string {
  return reducedMotion ? heroMotion.plateReady : heroMotion.titleRise
}

export function LandingHero({
  alt,
  plateClassName,
  landmarkClassName,
}: {
  alt: string
  plateClassName: string
  landmarkClassName: string
}) {
  const reducedMotion = useReducedMotion()
  const desktop = cartoonHeroPlatePath("desktop")
  const mobile = cartoonHeroPlatePath("mobile")
  const plateMotion = reducedMotion ? heroMotion.plateReady : `${heroMotion.plateEnter} ${heroMotion.plate}`

  return (
    <picture className={`${plateClassName} ${plateMotion}`}>
      <source media="(min-width: 768px)" srcSet={desktop} type="image/webp" />
      <img
        src={mobile}
        alt={alt}
        sizes="100vw"
        fetchPriority="high"
        className={landmarkClassName}
      />
    </picture>
  )
}