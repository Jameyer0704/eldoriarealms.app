import type { LucideIcon } from "lucide-react"
import {
  Compass,
  Heart,
  MessageCircle,
  Moon,
  Search,
  Shield,
  Sparkles,
  Swords,
  Footprints,
  Hand,
  Eye,
} from "lucide-react"

/** Pick a readable icon for a DM suggestion chip from its label. */
export function iconForStoryChoice(label: string): LucideIcon {
  const t = label.toLowerCase()
  if (/\b(fight|attack|strike|duel|kill|sword|weapon)\b/.test(t)) return Swords
  if (/\b(talk|speak|ask|convince|persuade|negotiate|greet|flirt|kiss|embrace)\b/.test(t)) return MessageCircle
  if (/\b(love|romance|heart|trust|comfort|hold)\b/.test(t)) return Heart
  if (/\b(look|watch|examine|inspect|study|read)\b/.test(t)) return Eye
  if (/\b(search|explore|wander|venture|scout|investigate)\b/.test(t)) return Search
  if (/\b(sneak|hide|stealth|quiet|slip)\b/.test(t)) return Moon
  if (/\b(defend|protect|guard|block|shield)\b/.test(t)) return Shield
  if (/\b(follow|trail|pursue|chase|run|flee|leave|go to|head|walk)\b/.test(t)) return Footprints
  if (/\b(touch|take|grab|pick|open|use|drink|eat)\b/.test(t)) return Hand
  if (/\b(magic|spell|cast|enchant|ritual)\b/.test(t)) return Sparkles
  if (/\b(venture|journey)\b/.test(t)) return Compass
  return Sparkles
}