import { listCampaignLibrary } from "@/app/actions/campaign-library-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { AdventuresClient } from "./adventures-client"

export const dynamic = "force-dynamic"
export const metadata = { title: "My Adventures — Eldoria" }

export default async function AdventuresPage() {
  let campaigns: CampaignLibraryCard[] = []
  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      campaigns = await listCampaignLibrary()
    } catch (error) {
      console.error("Failed to load adventures:", error)
    }
  }
  return <AdventuresClient initialCards={campaigns} />
}