import type { ReactNode } from "react"
import { stripStoryMarkdown } from "@/lib/game/story-markdown"
import styles from "./story-text.module.css"

export function StoryParagraph({ text }: { text: string }) {
  return <p className={styles.paragraph}>{formatInline(text)}</p>
}

function formatInline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="text-primary font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="text-muted-foreground italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    return stripStoryMarkdown(part)
  })
}