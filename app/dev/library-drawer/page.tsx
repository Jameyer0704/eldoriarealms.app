import { notFound } from "next/navigation"
import {
  LibraryDrawerPreview,
  type LibraryDrawerPreviewTab,
} from "@/components/game/library-drawer-preview"

const TABS = new Set<LibraryDrawerPreviewTab>(["inventory", "party", "quests", "powers"])

/** Local preview of the library drawer. Production builds 404. */
export default async function DevLibraryDrawerPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const { tab } = await searchParams
  const initial: LibraryDrawerPreviewTab = TABS.has(tab as LibraryDrawerPreviewTab)
    ? (tab as LibraryDrawerPreviewTab)
    : "inventory"
  return <LibraryDrawerPreview tab={initial} />
}
