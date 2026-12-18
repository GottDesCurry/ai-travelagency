import type { ReactNode } from 'react'
import { BRAND } from '@/lib/brand'

// The trip lives only in this browser (localStorage), so the page has nothing for search engines.
export const metadata = {
  title: `Meine Reise – ${BRAND.name}`,
  description: 'Deine gespeicherte Reise mit Flug, Hotel und Aktivitäten, nur in diesem Browser.',
  robots: { index: false, follow: true },
}

export default function MyTripLayout({ children }: { children: ReactNode }) { return children }
