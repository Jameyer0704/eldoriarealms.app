import type React from "react"
import Link from "next/link"

const className =
  "inline-flex w-full min-h-11 items-center justify-center rounded-full bg-primary px-4 text-base font-medium text-primary-foreground transition-transform active:scale-[0.98] sm:w-auto focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"

export function PrimaryAction({
  href,
  type = "button",
  children,
  disabled,
  onClick,
}: {
  href?: string
  type?: "button" | "submit"
  children: React.ReactNode
  disabled?: boolean
  onClick?: () => void
}) {
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={className} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}