import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { inspectPublicShareSnapshot } from "@/components/share/share-store"
import { publicShareAllowed } from "@/components/share/share-eligibility"
import { isShareId } from "@/components/share/share-ids"
import { siteOriginFromEnv } from "@/lib/seo/default-origin"

async function readViewableSnapshot(id: string) {
  if (!isShareId(id)) return null
  const view = await inspectPublicShareSnapshot(id)
  if (view.kind !== "ok") return null
  if (!(await publicShareAllowed(view.sessionId, view.turnId))) return null
  return view.snapshot
}

export const dynamic = "force-dynamic"
export const revalidate = 0

interface SharePageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { id } = await params
  const snapshot = await readViewableSnapshot(id)
  if (!snapshot) {
    return {
      title: "Eldoria Realms",
      robots: { index: false, follow: false },
    }
  }

  const scene = snapshot.sceneTitle
  const title = `Eldoria Realms: ${scene}`
  const description = snapshot.narrationExcerpt.slice(0, 160)
  const origin = siteOriginFromEnv()
  const url = `${origin}/s/${snapshot.id}`

  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Eldoria Realms",
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function ShareMomentPage({ params }: SharePageProps) {
  const { id } = await params
  const snapshot = await readViewableSnapshot(id)
  if (!snapshot) notFound()

  return (
    <main className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-xl min-w-0 flex-col gap-6 px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <p className="text-base tracking-[0.2em] text-primary">ELDORIA REALMS</p>
        <article className="rounded-xl border border-primary/30 bg-card/70 p-6 shadow-sm">
          <p className="text-base text-muted-foreground">{snapshot.sceneLocation}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-wide break-words">
            {snapshot.sceneTitle}
          </h1>
          <p className="mt-6 text-base leading-7 break-words">{snapshot.narrationExcerpt}</p>
          <blockquote className="mt-6 border-l-2 border-primary/50 pl-4 text-lg italic leading-8 break-words">
            “{snapshot.quotedLine}”
          </blockquote>
          <p className="mt-6 text-base text-muted-foreground">{snapshot.heroName}</p>
        </article>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-primary/30 bg-primary px-4 text-base text-primary-foreground"
        >
          Play free at eldoriarealms.app
        </Link>
      </div>
    </main>
  )
}
