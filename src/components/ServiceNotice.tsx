'use client'
import { useEffect, useState } from 'react'
import { isServiceStatus, type ServiceStatus } from '@/lib/service-status'
import { useI18n } from '@/components/I18nProvider'

/** Tells visitors before they search whether flight/hotel search and the AI are switched on. */
export default function ServiceNotice() {
  const { t } = useI18n()
  const [status, setStatus] = useState<ServiceStatus | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/status', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then((data: unknown) => { if (isServiceStatus(data)) setStatus(data) })
      .catch(() => { /* Without status the search still reports its own errors. */ })
    return () => controller.abort()
  }, [])
  if (!status || (status.search && status.ai && !status.testMode)) return null
  return <div className="service-notice" role="status">
    {!status.search && <p><strong>{t('service.notice')}:</strong> {t('service.searchOff')}</p>}
    {status.testMode && <p><strong>{t('service.testLabel')}:</strong> {t('service.testText')}</p>}
    {status.search && !status.ai && <p>{t('service.aiOff')}</p>}
  </div>
}
