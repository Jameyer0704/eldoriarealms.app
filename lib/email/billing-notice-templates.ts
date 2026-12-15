import "server-only"

function noticeShell(title: string, body: string, ctaUrl: string, cta: string, origin: string): string {
  const base = origin.replace(/\/$/, "")
  return `<div style="font-family:Georgia,serif;max-width:480px;margin:0 auto;padding:24px;background:#1a1612;color:#e8dcc8;border:1px solid #4a3c28;border-radius:8px">
  <h1 style="font-size:20px;color:#d4af37;margin:0 0 12px">${title}</h1>
  <p style="line-height:1.6">${body}</p>
  <p style="text-align:center;margin:24px 0">
    <a href="${ctaUrl}" style="background:#8b3a1f;color:#f5ead6;text-decoration:none;padding:12px 28px;border-radius:6px;display:inline-block">${cta}</a>
  </p>
  <p style="font-size:12px;color:#9a8a70;line-height:1.5">
    <a href="${base}/privacy" style="color:#9a8a70">Privacy</a> ·
    <a href="${base}/terms" style="color:#9a8a70">Terms</a> ·
    <a href="${base}/refunds" style="color:#9a8a70">Refunds</a><br/>
    Questions? support@validatedhire.com
  </p>
</div>`
}

export function annualRenewalNoticeEmail(args: {
  origin: string
  planName: string
  priceUsd: number
  renewalDate: Date
}): { subject: string; html: string } {
  const base = args.origin.replace(/\/$/, "")
  const dateLabel = args.renewalDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
  const price =
    args.priceUsd % 1 === 0 ? `$${args.priceUsd.toFixed(0)}` : `$${args.priceUsd.toFixed(2)}`
  return {
    subject: `Your Eldoria ${args.planName} plan renews soon`,
    html: noticeShell(
      "Annual renewal coming up",
      `Your <strong>${args.planName}</strong> plan is set to renew on <strong>${dateLabel}</strong> for <strong>${price}</strong> for another year. It renews automatically unless you cancel before that date. You can cancel any time on your Account page; you keep access through the period you already paid for.`,
      `${base}/account`,
      "Manage subscription",
      base,
    ),
  }
}

export type PriceChangeNoticeInput = {
  origin: string
  to: string
  planName: string
  currentPriceUsd: number
  newPriceUsd: number
  effectiveDate: Date
}

/** RC-EL-7(b): call from admin tooling when a price change is scheduled (not auto-triggered). */
export function priceChangeNoticeEmail(input: PriceChangeNoticeInput): { subject: string; html: string } {
  const base = input.origin.replace(/\/$/, "")
  const effective = input.effectiveDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
  const fmt = (n: number) => (n % 1 === 0 ? `$${n.toFixed(0)}` : `$${n.toFixed(2)}`)
  return {
    subject: `Upcoming price change for your Eldoria ${input.planName} plan`,
    html: noticeShell(
      "Price change notice",
      `Your <strong>${input.planName}</strong> plan price will change from <strong>${fmt(input.currentPriceUsd)}</strong> to <strong>${fmt(input.newPriceUsd)}</strong> on <strong>${effective}</strong>. If you do not agree, you may cancel before that date on your Account page. Renewals after the effective date use the new price.`,
      `${base}/account`,
      "Review account",
      base,
    ),
  }
}