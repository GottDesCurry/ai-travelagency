'use client'
import { useEffect } from 'react'

/** Registers the service worker in production builds; failures leave the site working as before. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => { /* Optional enhancement. */ })
  }, [])
  return null
}
