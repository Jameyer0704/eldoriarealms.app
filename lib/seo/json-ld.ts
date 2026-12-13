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

export function breadcrumbJsonLd(input: {
  origin: string
  slug: string
  title: string
  hub?: { name: string; path: string }
}) {
  const origin = input.origin.replace(/\/$/, "")
  const hub = input.hub ?? { name: "World", path: "/world" }
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem", position: 2, name: hub.name, item: `${origin}${hub.path}` },
      { "@type": "ListItem", position: 3, name: input.title, item: `${origin}/world/${input.slug}` },
    ],
  }
}

export function worldsCollectionJsonLd(input: { origin: string; name: string; description: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "CollectionPage" as const,
    name: input.name,
    description: input.description,
    url: `${origin}/worlds`,
    isPartOf: { "@type": "WebSite" as const, name: "Eldoria", url: origin },
  }
}

export function worldsItemListJsonLd(input: {
  origin: string
  cards: readonly { title: string; chronicleHref: string }[]
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "ItemList" as const,
    itemListElement: input.cards.map((card, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: card.title,
      url: `${origin}${card.chronicleHref}`,
    })),
  }
}

export function worldsBreadcrumbJsonLd(input: { origin: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "BreadcrumbList" as const,
    itemListElement: [
      { "@type": "ListItem" as const, position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem" as const, position: 2, name: "Worlds", item: `${origin}/worlds` },
    ],
  }
}

export function guidesCollectionJsonLd(input: { origin: string; name: string; description: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "CollectionPage" as const,
    name: input.name,
    description: input.description,
    url: `${origin}/guides`,
    isPartOf: { "@type": "WebSite" as const, name: "Eldoria", url: origin },
  }
}

export function guidesItemListJsonLd(input: {
  origin: string
  cards: readonly { title: string; guideHref: string }[]
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "ItemList" as const,
    itemListElement: input.cards.map((card, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: card.title,
      url: `${origin}${card.guideHref}`,
    })),
  }
}

export function guidesBreadcrumbJsonLd(input: { origin: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "BreadcrumbList" as const,
    itemListElement: [
      { "@type": "ListItem" as const, position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem" as const, position: 2, name: "Guides", item: `${origin}/guides` },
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