"use client"

export { COACH_REPLAY_EVENT } from "@/lib/game/coach-marks"
import { CoachMark } from "@/components/game/coach-mark"

export function FirstGameTutorialBanner() {
  return <CoachMark markId="play" />
}