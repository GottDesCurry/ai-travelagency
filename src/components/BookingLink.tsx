'use client'
import { httpsBookingLink, linkHost } from '@/lib/flight-offers'
import { useI18n } from './I18nProvider'

export default function BookingLink({ url, label }: { url?: string; label: string }) {
  const { t } = useI18n()
  const link = httpsBookingLink(url)
  if (!link) return <p className="text-sm text-gray-500">{t('link.missing')}</p>
  return <div className="space-y-1">
    <a href={link} target="_blank" rel="noopener noreferrer" className="primary-button">{label}</a>
    <p className="text-xs text-gray-500">{t('link.note', { host: linkHost(link) ? ` (${linkHost(link)})` : '' })}</p>
  </div>
}
