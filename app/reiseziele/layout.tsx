import type { ReactNode } from 'react'
import { BRAND } from '@/lib/brand'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata('/reiseziele', `Reiseziele für dein Budget – ${BRAND.name}`, 'Günstige Reiseziele ab der Schweiz nach Budget, Monat und Reisedauer, mit echten Flugpreisen, die Reisende in den letzten 7 Tagen gefunden haben.')

export default function ExploreLayout({ children }: { children: ReactNode }) { return children }
