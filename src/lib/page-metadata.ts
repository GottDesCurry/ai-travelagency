import type { Metadata } from 'next'
import { BRAND } from './brand'
import { SHARE_IMAGE } from './share-image'

// Metadata for a German content page: its own canonical address and share preview.
// Without this, a page inherits og:url and og:title of the start page from app/layout.tsx.
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: BRAND.name, locale: 'de_CH', type: 'website', images: [SHARE_IMAGE] },
  }
}
