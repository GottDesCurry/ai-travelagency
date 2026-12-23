import type { ReactNode } from 'react'
import { BRAND } from '@/lib/brand'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata('/wochenende', `Wochenend-Trips ab der Schweiz – ${BRAND.name}`, 'Günstige Wochenend-Trips ab der Schweiz: Freitag oder Samstag los, Sonntag oder Montag zurück, mit echten Flugpreisen aus den letzten 7 Tagen.')

export default function WeekendLayout({ children }: { children: ReactNode }) { return children }
