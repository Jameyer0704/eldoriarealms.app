export function creativeWorkJsonLd(input: {
  origin: string
  path: string
  name: string
  description: string
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "CreativeWork" as const,
    name: input.name,
    description: input.description,
    url: `${origin}${input.path}`,
    inLanguage: "en" as const,
    isPartOf: {
      "@type": "WebSite" as const,
      name: "Eldoria",
      url: origin,
    },
  }
}

export function breadcrumbListJsonLd(input: {
  origin: string
  crumbs: readonly { name: string; path: string }[]
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: input.crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.path === "/" ? origin : `${origin}${crumb.path}`,
    })),
  }
}

export function breadcrumbJsonLd(input: { origin: string; slug: string; title: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem", position: 2, name: "World", item: `${origin}/world` },
      { "@type": "ListItem", position: 3, name: input.title, item: `${origin}/world/${input.slug}` },
    ],
  }
}

export function audienceJsonLd(input: {
  origin: string
  path: string
  name: string
  description: string
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org",
    "@type": ["WebApplication", "VideoGame"],
    name: input.name,
    description: input.description,
    url: `${origin}${input.path}`,
    applicationCategory: "Game",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  }
}

export function faqPageJsonLd(faqs: readonly { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  }
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}