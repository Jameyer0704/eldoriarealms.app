import styles from "./story-text.module.css"
import { StoryParagraph } from "./story-paragraph"

export function StoryDetail({
  summary,
  body,
  defaultOpen = false,
}: {
  summary: string
  body: string
  defaultOpen?: boolean
}) {
  const fullText = body.trim() || summary.trim()
  const hasExtra = body.trim().length > 0 && body.trim() !== summary.trim()

  if (defaultOpen) {
    return (
      <div className={styles.detail}>
        <StoryParagraph text={fullText} />
      </div>
    )
  }

  return (
    <details className={styles.detail}>
      <summary className={styles.detailSummary}>
        <span className={styles.detailPreview}>{summary}</span>
        <span className={styles.detailToggleClosed}>Show more</span>
        <span className={styles.detailToggleOpen}>Show less</span>
      </summary>
      {hasExtra ? (
        <div className={styles.detailBody}>
          <StoryParagraph text={body} />
        </div>
      ) : (
        <div className={styles.detailBody}>
          <StoryParagraph text={fullText} />
        </div>
      )}
    </details>
  )
}