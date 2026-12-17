import { BRAND } from './brand'

// Picture that WhatsApp, Instagram, LinkedIn, X and search engines show when a page is shared.
// Drawn by app/og-image.png/route.tsx from BRAND, so a new name needs no new picture.
// Pages that set their own openGraph must list it again (Next.js replaces openGraph as a whole).
export const SHARE_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  alt: `${BRAND.name}: Ein Satz. Die ganze Reise.`,
} as const
