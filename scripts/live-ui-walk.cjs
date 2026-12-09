// Live walkthrough of the production site like a real user. Screenshots + API log in ./live-ui/.
// Uses a handful of real searches (SerpApi). Run by hand only.
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const BASE = process.env.BASE_URL || 'https://ai-travelagency.vercel.app'
const OUT = 'live-ui'; fs.mkdirSync(OUT, { recursive: true })
const log = []; const note = (...a) => { const s = a.join(' '); log.push(s); console.log(s) }
function day(n) { const d = new Date(Date.now() + n * 86400000); return d.toISOString().slice(0, 10) }
async function watch(page, tag) {
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') note(`[${tag}] console.${m.type()}: ${m.text().slice(0, 300)}`) })
  page.on('pageerror', e => note(`[${tag}] PAGEERROR: ${String(e).slice(0, 300)}`))
  page.on('response', async r => {
    const u = new URL(r.url()); if (!u.pathname.startsWith('/api/')) return
    let body = ''; try { body = (await r.text()).slice(0, 400) } catch { /* */ }
    note(`[${tag}] API ${r.request().method()} ${u.pathname}${u.search.slice(0, 120)} -> ${r.status()} ${body.replace(/\s+/g, ' ')}`)
  })
  page.on('requestfailed', r => note(`[${tag}] REQFAILED ${r.url().slice(0, 150)} ${r.failure()?.errorText}`))
}
async function step(name, fn) { const t = Date.now(); try { await fn(); note(`STEP OK ${name} (${Date.now() - t} ms)`) } catch (e) { note(`STEP FAIL ${name}: ${String(e).slice(0, 400)}`) } }
async function text(page, sel, name) { try { const t = await page.locator(sel).first().innerText({ timeout: 3000 }); fs.writeFileSync(`${OUT}/${name}.txt`, t) } catch (e) { note(`no text ${name}`) } }
async function skipIntro(page) { const d = page.getByRole('dialog', { name: 'Flugintro' }); if (await d.isVisible().catch(() => false)) await page.keyboard.press('Escape') }

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ locale: 'de-CH', viewport: { width: 1366, height: 900 }, extraHTTPHeaders: { 'Accept-Language': 'de-CH,de;q=0.9' } })
  const page = await ctx.newPage(); await watch(page, 'desk')
  await step('home', async () => { await page.goto(BASE, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500); await skipIntro(page); await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true }) })
  await step('search ZRH-BCN', async () => {
    await page.getByLabel('Abflugort', { exact: true }).fill('Zürich')
    await page.getByLabel('Reiseziel', { exact: true }).fill('Barcelona')
    await page.getByLabel('Hinreise / Check-in').fill(day(40))
    await page.getByLabel('Rückreise / Check-out').fill(day(44))
    await page.getByRole('button', { name: 'Suche starten' }).click()
    await page.waitForTimeout(2000)
    await page.waitForFunction(() => !/Suche läuft|Suche Flüge|Suche Hotels|wird gesucht/i.test(document.querySelector('[role=status]')?.textContent || ''), null, { timeout: 90000 }).catch(() => note('status still busy after 90s'))
    await page.waitForTimeout(3000)
    await page.screenshot({ path: `${OUT}/02-search-results.png`, fullPage: true }); await text(page, 'main', '02-search-main')
  })
  await step('planner', async () => {
    await page.goto(BASE, { waitUntil: 'networkidle' }); await skipIntro(page)
    await page.getByLabel('Dein Reisewunsch').fill('Ab Zürich, 2 Personen, 4 Nächte im März ans Meer, Budget 900 CHF')
    await page.getByRole('button', { name: 'Reise planen' }).click()
    await page.getByRole('button', { name: 'Reise zusammenstellen' }).first().waitFor({ timeout: 60000 })
    await page.waitForTimeout(1500)
    await page.locator('#trip-planner-title').scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${OUT}/03-planner-ideas.png`, fullPage: true }); await text(page, 'section[aria-labelledby=trip-planner-title]', '03-planner-ideas')
    await page.getByRole('button', { name: 'Reise zusammenstellen' }).first().click()
    await page.getByRole('button', { name: /Meine Reise/ }).first().waitFor({ timeout: 120000 }).catch(() => note('no save button after 120s'))
    await page.waitForTimeout(2000)
    await page.screenshot({ path: `${OUT}/04-planner-package.png`, fullPage: true }); await text(page, 'section[aria-labelledby=trip-planner-title]', '04-planner-package')
    const save = page.getByRole('button', { name: 'In «Meine Reise» übernehmen' })
    if (await save.isVisible().catch(() => false)) { await save.click(); note('saved to Meine Reise') }
  })
  await step('meine-reise', async () => { await page.goto(`${BASE}/meine-reise`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/05-meine-reise.png`, fullPage: true }); await text(page, 'main', '05-meine-reise') })
  await step('route page', async () => { await page.goto(`${BASE}/fluege/zuerich-lissabon`, { waitUntil: 'networkidle' }); await page.screenshot({ path: `${OUT}/06-route.png`, fullPage: true }) })
  for (const p of ['/hilfe', '/kontakt', '/datenschutz', '/agb', '/fluege']) await step(`page ${p}`, async () => { const r = await page.goto(BASE + p); note(`${p} -> ${r?.status()}`) })
  await ctx.close()
  const mctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'de-CH' })
  const m = await mctx.newPage(); await watch(m, 'mobile')
  await step('mobile home', async () => { await m.goto(BASE, { waitUntil: 'networkidle' }); await m.waitForTimeout(1500); await skipIntro(m); await m.screenshot({ path: `${OUT}/07-mobile-home.png`, fullPage: true }) })
  await step('mobile planner area', async () => { await m.getByLabel('Dein Reisewunsch').scrollIntoViewIfNeeded(); await m.screenshot({ path: `${OUT}/08-mobile-planner.png` }) })
  await mctx.close()
  const ectx = await browser.newContext({ locale: 'en-GB', extraHTTPHeaders: { 'Accept-Language': 'en-GB,en;q=0.9' } })
  const e = await ectx.newPage(); await watch(e, 'en')
  await step('english home', async () => { await e.goto(BASE, { waitUntil: 'networkidle' }); await skipIntro(e); await e.screenshot({ path: `${OUT}/09-en-home.png`, fullPage: true }); await text(e, 'body', '09-en-body') })
  await browser.close()
  fs.writeFileSync(`${OUT}/log.txt`, log.join('\n'))
})()
