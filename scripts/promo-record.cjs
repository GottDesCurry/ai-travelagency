// Records frame sequences of the live site in a phone viewport for short promo videos.
// Output: promo-out/<video>/NNNN.jpg + manifest.json + log.txt. Real live data only.
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const BASE = process.env.BASE_URL || 'https://ai-travelagency.vercel.app'
const OUT = 'promo-out'; fs.mkdirSync(OUT, { recursive: true })
const log = []; const note = (...a) => { const s = a.join(' '); log.push(s); console.log(s) }
const HIDE = '.wordmark,.brand-icon,.brand-dot,footer{visibility:hidden!important} ::-webkit-scrollbar{display:none}'

function recorder(page, name) {
  const dir = `${OUT}/${name}`; fs.mkdirSync(dir, { recursive: true })
  const manifest = []; let n = 0
  return {
    async snap(label = '') {
      const file = `${String(n++).padStart(4, '0')}.jpg`
      await page.screenshot({ path: `${dir}/${file}`, type: 'jpeg', quality: 88 })
      manifest.push({ file, label, t: Date.now() })
    },
    save() { fs.writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest, null, 1)) },
  }
}
async function prep(page) {
  await page.addStyleTag({ content: HIDE }).catch(() => {})
  const d = page.getByRole('dialog', { name: 'Flugintro' })
  if (await d.isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400) }
}
async function typeIn(page, rec, locator, text, label) {
  await locator.click(); await locator.fill('')
  for (let i = 0; i < text.length; i += 2) { await locator.pressSequentially(text.slice(i, i + 2), { delay: 10 }); await rec.snap(label) }
}
// Smooth scroll by CSS pixels, one frame per step.
async function scroll(page, rec, px, label, step = 22) {
  const steps = Math.max(1, Math.round(Math.abs(px) / step))
  for (let i = 0; i < steps; i++) { await page.evaluate(s => window.scrollBy(0, s), Math.sign(px) * step); await page.waitForTimeout(30); await rec.snap(label) }
}
async function scrollTo(page, rec, locator, label, offset = 80) {
  const y = await locator.evaluate((el, o) => el.getBoundingClientRect().top - o, offset)
  await scroll(page, rec, y, label)
}
async function hold(rec, label, n = 1) { for (let i = 0; i < n; i++) await rec.snap(label) }
async function text(page, sel, file) { try { fs.writeFileSync(`${OUT}/${file}.txt`, await page.locator(sel).first().innerText({ timeout: 3000 })) } catch { note('no text', file) } }
function watch(page, tag) {
  page.on('pageerror', e => note(`[${tag}] PAGEERROR ${String(e).slice(0, 200)}`))
  page.on('response', async r => { if (process.env.QUIET) return; const u = new URL(r.url()); if (!u.pathname.startsWith('/api/')) return; let b = ''; try { b = (await r.text()).slice(0, 300) } catch { /* */ } note(`[${tag}] ${u.pathname}${u.search.slice(0, 100)} -> ${r.status()} ${b.replace(/\s+/g, ' ')}`) })
}
async function run(browser, name, fn) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 693 }, locale: 'de-CH', extraHTTPHeaders: { 'Accept-Language': 'de-CH,de;q=0.9' } })
  const page = await ctx.newPage(); watch(page, name)
  const rec = recorder(page, name); const t = Date.now()
  try { await fn(page, rec); note(`DONE ${name} ${Date.now() - t} ms`) } catch (e) { note(`FAIL ${name}: ${String(e).slice(0, 400)}`); await rec.snap('fail') }
  rec.save(); await ctx.close()
}

;(async () => {
  const browser = await chromium.launch({ args: ['--lang=de-CH'] })
  const only = (process.env.ONLY || 'weekend,planner,search,january').split(',')

  if (only.includes('weekend')) await run(browser, 'weekend', async (page, rec) => {
    await page.goto(`${BASE}/wochenende`, { waitUntil: 'networkidle' }); await prep(page); await page.waitForTimeout(800)
    await hold(rec, 'start', 2)
    await page.locator('#weekend-origin').selectOption('ZRH'); await hold(rec, 'origin')
    await page.locator('#weekend-budget').selectOption('200'); await hold(rec, 'budget')
    await page.locator('button[type=submit]').click(); await hold(rec, 'loading')
    await page.locator('.explore-grid').waitFor({ timeout: 60000 })
    await page.waitForTimeout(1500); await prep(page)
    await scrollTo(page, rec, page.locator('[role=status]').first(), 'results', 120)
    await hold(rec, 'count', 2)
    const ist = page.locator('.weekend-card', { hasText: 'Istanbul' })
    await scrollTo(page, rec, ist, 'to-ist', 140)
    await hold(rec, 'ist', 2)
    await ist.getByRole('button', { name: /Live-Preis/ }).click(); await hold(rec, 'ist-loading'); await ist.locator('.live-price-amount').waitFor({ timeout: 45000 }).catch(() => note('no live price')); await page.waitForTimeout(500)
    await hold(rec, 'ist-price', 3)
    await scroll(page, rec, 1300, 'scroll')
    await hold(rec, 'end')
    await text(page, 'main', 'weekend')
  })

  if (only.includes('planner')) await run(browser, 'planner', async (page, rec) => {
    await page.goto(BASE, { waitUntil: 'networkidle' }); await prep(page); await page.waitForTimeout(800)
    await hold(rec, 'home', 2)
    await scrollTo(page, rec, page.locator('#trip-planner-title'), 'to-planner', 90)
    await typeIn(page, rec, page.locator('#trip-planner-wish'), '4 Tage Sonne im März, unter 600 CHF ab Zürich, gerne mit gutem Essen', 'typing')
    await page.getByRole('button', { name: 'Reise planen' }).click(); await hold(rec, 'thinking')
    await page.getByRole('button', { name: 'Reise zusammenstellen' }).first().waitFor({ timeout: 90000 })
    await page.waitForTimeout(6000); await prep(page)
    await scrollTo(page, rec, page.locator('#trip-planner-title'), 'ideas', 70)
    await hold(rec, 'ideas', 2)
    await scroll(page, rec, 700, 'ideas-scroll')
    await hold(rec, 'ideas-end')
    await text(page, 'section[aria-labelledby=trip-planner-title]', 'planner-ideas')
    const btn = page.getByRole('button', { name: 'Reise zusammenstellen' }).first()
    await btn.scrollIntoViewIfNeeded(); await hold(rec, 'before-build'); await btn.click(); await page.waitForTimeout(1200); await hold(rec, 'building')
    await page.getByRole('button', { name: /Meine Reise/ }).first().waitFor({ timeout: 150000 })
    await page.waitForTimeout(2500); await prep(page)
    await scrollTo(page, rec, page.locator('#trip-planner-title'), 'package', 70)
    await hold(rec, 'package', 2)
    await scroll(page, rec, 2600, 'package-scroll')
    await hold(rec, 'package-end')
    await text(page, 'section[aria-labelledby=trip-planner-title]', 'planner-package')
  })

  const searchFlow = (dest, dep, ret, tag) => async (page, rec) => {
    await page.goto(BASE, { waitUntil: 'networkidle' }); await prep(page); await page.waitForTimeout(800)
    await hold(rec, 'home', 2)
    await typeIn(page, rec, page.locator('#origin'), 'Zürich', 'typing')
    await typeIn(page, rec, page.locator('#destination'), dest, 'typing')
    await page.locator('#departure-date').fill(dep); await hold(rec, 'dates')
    await page.locator('#return-date').fill(ret)
    await page.locator('#adults').fill('1'); await hold(rec, 'filled', 2)
    await page.getByRole('button', { name: 'Suche starten' }).click(); await page.waitForTimeout(800); await hold(rec, 'loading')
    await page.waitForTimeout(3000); await hold(rec, 'loading2')
    await page.waitForFunction(() => !/Suche läuft|Suche Flüge|Suche Hotels|wird gesucht/i.test(document.querySelector('[role=status]')?.textContent || ''), null, { timeout: 90000 }).catch(() => note('still busy'))
    await page.locator('#flights-title').waitFor({ timeout: 30000 })
    await page.waitForTimeout(3000); await prep(page)
    await scrollTo(page, rec, page.locator('#flights-title'), 'flights', 70)
    await hold(rec, 'flights', 2)
    await scroll(page, rec, 1400, 'flights-scroll')
    const hotels = page.locator('#hotels-title')
    if (await hotels.count()) { await scrollTo(page, rec, hotels, 'to-hotels', 70); await hold(rec, 'hotels', 2); await scroll(page, rec, 900, 'hotels-scroll') }
    await hold(rec, 'end')
    await text(page, 'main', tag)
  }
  if (only.includes('search')) await run(browser, 'search', searchFlow('Barcelona', '2027-02-12', '2027-02-15', 'search'))
  if (only.includes('january')) await run(browser, 'january', searchFlow('Barcelona', '2027-01-22', '2027-01-24', 'january'))

  await browser.close()
  fs.writeFileSync(`${OUT}/log.txt`, log.join('\n'))
})()
