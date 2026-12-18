import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { BRAND } from './brand'

// App and browser icons, drawn from BRAND.initial at build time, so a new name needs no new
// picture files. Look: light-to-deep blue square with the dark initial (as the old PNG files).

export const BRAND_ICONS = {
  'icon-192.png': { size: 192, maskable: false },
  'icon-512.png': { size: 512, maskable: false },
  'icon-maskable-512.png': { size: 512, maskable: true },
  'apple-touch-icon.png': { size: 180, maskable: true },
} as const
export type BrandIconFile = keyof typeof BRAND_ICONS

export const isBrandIconFile = (value: string): value is BrandIconFile => Object.hasOwn(BRAND_ICONS, value)

/** Square icon; `maskable` fills the whole square (the system rounds it) and keeps the letter in the safe zone. */
export async function brandIcon(size: number, maskable: boolean): Promise<ImageResponse> {
  const font = await readFile(join(process.cwd(), 'assets/fonts/BricolageGrotesque-ExtraBold.ttf'))
  const response = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: maskable ? 0 : size * 0.22, background: 'linear-gradient(135deg, #8fd0ff 0%, #4a86ff 100%)', color: '#071833', fontFamily: 'Display', fontSize: size * (maskable ? 0.46 : 0.58), letterSpacing: -size * 0.02, paddingBottom: size * 0.04 }}>
        {BRAND.initial}
      </div>
    ),
    { width: size, height: size, fonts: [{ name: 'Display', data: font, weight: 800, style: 'normal' }] },
  )
  // Same address after a rename: browsers must ask again instead of keeping the old icon for a year.
  response.headers.set('Cache-Control', BRAND_IMAGE_CACHE)
  return response
}

export const BRAND_IMAGE_CACHE = 'public, max-age=0, must-revalidate'
