"use client"

import { CoachMark } from "@/components/game/coach-mark"

interface OnboardingProps {
  id?: string
  onComplete: () => void
  onSkip?: () => void
}

export function Onboarding({ id, onComplete }: OnboardingProps) {
  return <CoachMark id={id} markId="lobby" focusOnOpen onDismiss={onComplete} />
}
