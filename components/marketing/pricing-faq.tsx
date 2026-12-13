import type { PricingFaqItem } from "@/lib/pricing/faq"

export function PricingFaq({ items }: { items: readonly PricingFaqItem[] }) {
  return (
    <section className="panel-ornate min-w-0 p-4 sm:p-6 reveal reveal-5">
      <h2 className="font-display text-lg text-gilt mb-4">Pricing and turns</h2>
      <div className="min-w-0 space-y-0">
        {items.map((item) => (
          <details key={item.id} className="min-w-0 border-b border-border/60">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center text-base [&::-webkit-details-marker]:hidden">
              {item.question}
            </summary>
            <p className="break-words pb-3 text-base text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}