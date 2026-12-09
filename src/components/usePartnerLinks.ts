'use client'
import { useEffect, useState } from 'react'
import { isPartnerStatus, partnerRedirect } from '@/lib/affiliate'
import { record } from '@/lib/flight-offers'

// One status request per page load, shared by all booking buttons.
let pending: Promise<boolean> | null = null
function partnerLinksActive(): Promise<boolean> {
  pending ??= fetch('/api/status', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then((data: unknown) => { const partners = record(data).partners; return isPartnerStatus(partners) && partners.links })
    .catch(() => false)
  return pending
}

/** Whether partner links are set up (false until the status is known). */
export function usePartnerLinksActive(): boolean {
  const [active, setActive] = useState(false)
  useEffect(() => {
    let alive = true
    partnerLinksActive().then(value => { if (alive) setActive(value) })
    return () => { alive = false }
  }, [])
  return active
}

/** Returns a function that routes provider links through our partner redirect once it is set up. */
export function usePartnerLinks(): (link: string) => string {
  const active = usePartnerLinksActive()
  return link => active ? partnerRedirect(link) : link
}
