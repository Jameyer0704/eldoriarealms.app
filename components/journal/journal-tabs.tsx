"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import styles from "./journal.module.css"

export type JournalTabId = "quests" | "bonds" | "places" | "choices"

const TABS: { id: JournalTabId; label: string }[] = [
  { id: "quests", label: "Quests" },
  { id: "bonds", label: "Bonds" },
  { id: "places", label: "Places" },
  { id: "choices", label: "Choices" },
]

export function JournalTabs({
  defaultTab = "quests",
  requestTab,
  requestNonce = 0,
  quests,
  bonds,
  places,
  choices,
}: {
  defaultTab?: JournalTabId
  /** When set, switches the visible journal section (e.g. Quests chrome). */
  requestTab?: JournalTabId | null
  /** Bumps on every chrome request so a repeated Quests click still switches tabs. */
  requestNonce?: number
  quests: ReactNode
  bonds: ReactNode
  places: ReactNode
  choices: ReactNode
}) {
  const [tab, setTab] = useState(defaultTab)

  useEffect(() => {
    if (requestTab) setTab(requestTab)
  }, [requestTab, requestNonce])
  const listRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState({ width: 0, left: 0 })

  useEffect(() => {
    const measure = () => {
      const list = listRef.current
      if (!list) return
      const active = list.querySelector<HTMLElement>(`[data-state="active"]`)
      if (!active) return
      const listBox = list.getBoundingClientRect()
      const tabBox = active.getBoundingClientRect()
      setIndicator({
        width: tabBox.width,
        left: tabBox.left - listBox.left,
      })
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [tab])

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as JournalTabId)}
      className={`${styles.root} min-w-0 max-w-full overflow-x-hidden`}
    >
      <div className={styles.tabBarSticky}>
        <div ref={listRef} className={styles.tabBarWrap}>
          <span
            className={styles.tabIndicator}
            style={{
              width: indicator.width,
              transform: `translateX(${indicator.left}px)`,
            }}
            aria-hidden
          />
          <TabsList aria-label="Journal sections" className={styles.tabsList}>
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className={styles.tabTrigger}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </div>
      <TabsContent value="quests" className={styles.tabPanel}>
        {quests}
      </TabsContent>
      <TabsContent value="bonds" className={styles.tabPanel}>
        {bonds}
      </TabsContent>
      <TabsContent value="places" className={styles.tabPanel}>
        {places}
      </TabsContent>
      <TabsContent value="choices" className={styles.tabPanel}>
        {choices}
      </TabsContent>
    </Tabs>
  )
}