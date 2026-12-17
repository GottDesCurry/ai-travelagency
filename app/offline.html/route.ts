import { BRAND } from '@/lib/brand'

// Page the service worker (public/sw.js) shows without a connection. Built from BRAND so a new
// name needs no change here. Static: generated once at build time.
export const dynamic = 'force-static'

const PAGE = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#050c1c">
<title>Offline – ${BRAND.name}</title>
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#050c1c; color:#edf6ff; font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif; }
  main { max-width:520px; padding:32px 24px; }
  .mark { display:inline-grid; place-items:center; width:44px; height:44px; border-radius:12px; background:linear-gradient(145deg,#8deaff,#4478ff); color:#04162e; font-weight:700; font-size:30px; }
  h1 { font-size:28px; margin:22px 0 10px; }
  p { color:#abc0d8; line-height:1.6; }
  a { display:inline-block; margin-top:14px; padding:13px 20px; border-radius:12px; background:linear-gradient(135deg,#79e6ff,#4276ff); color:#04162e; font-weight:600; text-decoration:none; }
</style>
</head>
<body>
<main>
  <span class="mark" aria-hidden="true">${BRAND.initial}</span>
  <h1>Keine Internetverbindung</h1>
  <p>Die Suche nach Flügen und Hotels braucht eine Verbindung. Deine gespeicherte Reise kannst du trotzdem ansehen, wenn du sie auf diesem Gerät schon einmal geöffnet hast.</p>
  <a href="/meine-reise">Meine Reise öffnen</a>
</main>
</body>
</html>
`

export function GET() {
  return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
