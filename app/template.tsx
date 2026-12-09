"use client"

import { PageTransition } from "@/components/motion/page-transition"
import type { ReactNode } from "react"

export default function RootTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>
}