import { BRAND_ICONS, brandIcon, isBrandIconFile } from '@/lib/brand-icon'

// /icons/icon-192.png and friends (manifest, Apple, service worker, Organization logo).
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(BRAND_ICONS).map(file => ({ file }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!isBrandIconFile(file)) return new Response('Not found', { status: 404 })
  const icon = BRAND_ICONS[file]
  return brandIcon(icon.size, icon.maskable)
}
