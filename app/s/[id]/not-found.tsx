import Link from "next/link"

export default function ShareMomentNotFound() {
  return (
    <main className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-xl min-w-0 flex-col gap-4 px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <h1 className="font-display text-3xl font-semibold tracking-wide">This moment is not public</h1>
        <p className="text-base text-muted-foreground">
          The link may have been revoked, or it never existed.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-base text-primary underline"
        >
          Play free at eldoriarealms.app
        </Link>
      </div>
    </main>
  )
}
