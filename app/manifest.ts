import { BRAND } from '@/lib/brand'
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} – AI Reiseplaner`,
    short_name: BRAND.name,
    description: 'Flüge, Hotels und deine Reise an einem Ort. Gebucht wird beim Anbieter.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#050c1c',
    theme_color: '#050c1c',
    lang: 'de-CH',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Meine Reise', url: '/meine-reise', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }] },
    ],
  }
}
