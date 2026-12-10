// iWantIt service worker. Kept tiny on purpose: it caches nothing, so pages
// and data are always fresh. It is here so the site installs as an app
// (Android shows «Поділитися → iWantIt» only for installed apps) and to show
// a friendly page instead of the browser's error when the phone is offline.
// Navigation preload starts the page request while the worker boots, so
// navigations aren't slowed down.

const OFFLINE_PAGE = `<!doctype html><html lang="uk"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Немає з'єднання · iWantIt</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;
background:#F3EEFF;color:#1B1340;font:500 17px/1.5 system-ui,sans-serif;
text-align:center;padding:24px;box-sizing:border-box}
h1{font-size:24px;margin:0 0 8px}button{margin-top:20px;padding:12px 22px;
border:2px solid #1B1340;border-radius:14px;background:#FFD23F;color:inherit;
font:700 16px system-ui,sans-serif;box-shadow:3px 3px 0 #1B1340}</style>
</head><body><div><h1>Немає з'єднання з інтернетом</h1>
<p>Перевірте мережу і спробуйте ще раз.</p>
<button onclick="location.reload()">Спробувати ще раз</button></div>
</body></html>`

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable()
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') {
    return
  }
  event.respondWith(
    (async () => {
      try {
        return (await event.preloadResponse) || (await fetch(event.request))
      } catch {
        return new Response(OFFLINE_PAGE, {
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })
      }
    })(),
  )
})
