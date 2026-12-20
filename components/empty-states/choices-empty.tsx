import { EmptyStateFrame } from "./empty-state-frame"

const CHOICES_VIGNETTE = "/images/eldoria/cartoon/ui/empty-choices.webp"

export function ChoicesEmpty() {
  return (
    <EmptyStateFrame
      heading="Nothing lingers yet"
      body="The choices you make will be remembered here, and some will come back to you."
      glyph="🕯️"
      imageSrc={CHOICES_VIGNETTE}
    />
  )
}