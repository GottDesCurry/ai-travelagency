'use client'

import * as Sentry from '@sentry/nextjs'
import Link from 'next/link'
import { useEffect } from 'react'

// Last-resort error page when the root layout itself fails. Reports the error to Sentry.
// The layout (and with it the language setting) is gone here, so the text is short and bilingual.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { Sentry.captureException(error) }, [error])
  return (
    <html lang="de">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '3rem 1.5rem', textAlign: 'center' }}>
        <h1>Etwas ist schiefgelaufen.</h1>
        <p>Something went wrong. Der Fehler wurde gemeldet.</p>
        <p style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <button type="button" onClick={() => reset()}>Nochmals versuchen</button>
          <Link href="/">Zur Startseite</Link>
        </p>
      </body>
    </html>
  )
}
