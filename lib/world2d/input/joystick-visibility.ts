/** Phone portrait, phone landscape, and other short viewports keep the stick. */
export function virtualJoystickVisible(viewport: { width: number; height: number }): boolean {
  return viewport.width < 768 || viewport.height <= 500
}
