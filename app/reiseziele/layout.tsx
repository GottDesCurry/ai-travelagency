import type { ReactNode } from 'react'
import { BRAND } from '@/lib/brand'

export const metadata = {
  title: `Reiseziele für dein Budget – ${BRAND.name}`,
  description: 'Günstige Reiseziele ab der Schweiz nach Budget, Monat und Reisedauer, mit echten Flugpreisen, die Reisende in den letzten 48 Stunden gefunden haben.',
}

export default function ExploreLayout({ children }: { children: ReactNode }) { return children }
