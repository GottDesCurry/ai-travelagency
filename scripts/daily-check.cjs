// Daily check of the live site (GitHub Actions, see .github/workflows/daily-check.yml).
// Costs nothing worth counting: no RapidAPI or SerpApi request; one tiny OpenAI request
// through the live site (city correction, a fraction of a hundredth of a cent).
// Prints one line per check and exits with 1 when something fails, so the workflow can alert.
const BASE = (process.env.SITE_URL || 'https://ai-travelagency.vercel.app').replace(/\/$/, '')
const TYPOS = ['Barcelna', 'Münchn', 'Kopenhagn', 'Lissabn', 'Amsterdm', 'Stockholn', 'Budapset']

async function get(path, init) {
  const response = await fetch(BASE + path, { signal: AbortSignal.timeout(30000), redirect: 'manual', ...init })
  return { status: response.status, text: await response.text() }
}
function json(text) { try { return JSON.parse(text) } catch { return null } }

const checks = [
  ['Startseite', async () => { const r = await get('/'); return r.status === 200 || `HTTP ${r.status}` }],
  ['Rechtliche Seiten', async () => {
    for (const path of ['/impressum', '/datenschutz']) { const r = await get(path); if (r.status !== 200) return `${path} HTTP ${r.status}` }
    return true
  }],
  ['Schlüssel gesetzt (/api/status)', async () => {
    const r = await get('/api/status'), s = json(r.text)
    if (r.status !== 200 || !s) return `HTTP ${r.status}`
    const missing = [['Suche', s.search], ['KI', s.ai], ['Flugpreise Aviasales', s.partners?.flightPrices], ['Partnerlinks', s.partners?.links], ['Aktivitäten', s.partners?.activities], ['Booking (RapidAPI)', s.flightSources?.booking], ['Google Flights', s.flightSources?.googleFlights]]
      .filter(([, on]) => on !== true).map(([name]) => name)
    return missing.length === 0 || `fehlt: ${missing.join(', ')}`
  }],
  ['Flugpreise auf Routenseite (Aviasales)', async () => {
    const r = await get('/fluege/zuerich-barcelona')
    if (r.status !== 200) return `HTTP ${r.status}`
    return /CHF\s?\d/.test(r.text) || 'keine Preise auf der Seite'
  }],
  ['KI antwortet (OpenAI-Guthaben)', async () => {
    const input = TYPOS[new Date().getUTCDate() % TYPOS.length]
    const r = await get('/api/ai-correct-city', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input }) })
    const body = json(r.text)
    return (r.status === 200 && typeof body?.corrected === 'string' && body.corrected.trim().length > 0) || `HTTP ${r.status} ${typeof body?.error === 'string' ? body.error : ''}`.trim()
  }],
]

;(async () => {
  let failed = 0
  for (const [name, run] of checks) {
    let result
    try { result = await run() } catch (error) { result = error instanceof Error ? error.message : 'Fehler' }
    if (result === true) console.log(`OK     ${name}`)
    else { failed += 1; console.log(`FEHLER ${name}: ${result}`) }
  }
  console.log(failed ? `\n${failed} von ${checks.length} Prüfungen fehlgeschlagen (${BASE}).` : `\nAlle ${checks.length} Prüfungen ok (${BASE}).`)
  process.exit(failed ? 1 : 0)
})()
