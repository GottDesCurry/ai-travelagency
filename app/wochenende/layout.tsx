import type { ReactNode } from 'react'
import { BRAND } from '@/lib/brand'

export const metadata = {
  title: `Wochenend-Trips ab der Schweiz – ${BRAND.name}`,
  description: 'Günstige Wochenend-Trips ab der Schweiz: Freitag oder Samstag los, Sonntag oder Montag zurück, mit echten Flugpreisen, die Reisende in den letzten 48 Stunden gefunden haben.',
}

export default function WeekendLayout({ children }: { children: ReactNode }) { return children }
