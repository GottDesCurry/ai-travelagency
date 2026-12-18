import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { BRAND } from '@/lib/brand'
import { SHARE_IMAGE } from '@/lib/share-image'
import { BRAND_IMAGE_CACHE } from '@/lib/brand-icon'

// Share picture (1200×630), built once at build time. Colours follow the start page:
// night blue, the warm sunrise accent and the round «b.» logo.
export const dynamic = 'force-static'

export async function GET() {
  const display = await readFile(join(process.cwd(), 'assets/fonts/BricolageGrotesque-ExtraBold.ttf'))
  const response = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '72px 80px', background: 'linear-gradient(160deg, #050c1c 0%, #0a1d3f 62%, #1b2f5c 100%)', color: '#f3f6ff', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div style={{ width: 76, height: 76, borderRadius: 22, background: 'linear-gradient(135deg, #7cc4ff, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontFamily: 'Display', color: '#050c1c' }}>{BRAND.initial}</div>
          <div style={{ display: 'flex', fontSize: 46, fontFamily: 'Display', letterSpacing: -1 }}>
            {BRAND.wordmark}<span style={{ color: '#ffc46b' }}>.</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div style={{ display: 'flex', fontSize: 96, fontFamily: 'Display', letterSpacing: -3, lineHeight: 1.02 }}>Ein Satz. Die ganze Reise.</div>
          <div style={{ display: 'flex', fontSize: 34, color: '#c3cfe8', lineHeight: 1.3, maxWidth: 940 }}>Echte Flüge, Hotels und ein Tagesplan mit KI. Gebucht wird direkt beim Anbieter.</div>
        </div>
        <div style={{ display: 'flex', gap: 18 }}>
          {['Flug', 'Hotel', 'Tagesplan'].map(label => (
            <div key={label} style={{ display: 'flex', padding: '12px 26px', borderRadius: 999, border: '2px solid rgba(255,196,107,0.7)', color: '#ffc46b', fontSize: 28, fontWeight: 600, alignItems: 'center', gap: 12 }}><div style={{ width: 12, height: 12, borderRadius: 6, background: '#ffc46b' }}/>{label}</div>
          ))}
        </div>
      </div>
    ),
    { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height, fonts: [{ name: 'Display', data: display, weight: 800, style: 'normal' }] },
  )
  response.headers.set('Cache-Control', BRAND_IMAGE_CACHE)
  return response
}
