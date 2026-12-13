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