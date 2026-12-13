"use client"

import { CoachMark } from "@/components/game/coach-mark"

interface OnboardingProps {
  onComplete: () => void
  onSkip?: () => void
}

export function Onboarding(_props: OnboardingProps) {
  return <CoachMark markId="lobby" />
}