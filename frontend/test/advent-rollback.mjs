// Use a fresh disposable Postgres database. Build both revisions' Go servers and frontend assets first.
// ROLLBACK_DATABASE_URL=... CLERK_ISSUER=... node frontend/test/advent-rollback.mjs BASE_BIN BASE_DIST NEW_BIN NEW_DIST
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const [baselineBin, baselineDist, currentBin, currentDist] = process.argv.slice(2)
const database = process.env.ROLLBACK_DATABASE_URL
const port = process.env.ROLLBACK_PORT ?? '4293'
const origin = `http://localhost:${port}`
const localAdvent = '/promo/eneba-advent-calendar'
const officialAdvent = `https://www.eneba.com${localAdvent}`
const gta = '/promo/gta-6-keys'
const cheap = '/promo/cheap-games'

assert(baselineBin && baselineDist && currentBin && currentDist && database && process.env.CLERK_ISSUER,
  'Provide both binaries and dist directories, an empty ROLLBACK_DATABASE_URL, and CLERK_ISSUER.')
function sql(statement) {
  return execFileSync('psql', ['-XAt', '--set', 'ON_ERROR_STOP=1', '--dbname', database, '--command', statement],
    { encoding: 'utf8' }).trim()
}
assert.equal(sql("SELECT to_regclass('public.promotions') IS NULL"), 't', 'Use a fresh database.')

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome' })

async function run(stage, bin, dist, versioned) {
  const server = spawn(resolve(bin), [], {
    env: { ...process.env, DATABASE_URL: database, DIST_DIR: resolve(dist), PORT: port, PUBLIC_ORIGIN: origin, PAYMENT_MODE: 'simulation' },
    stdio: ['ignore', 'inherit', 'inherit'],
  })
  const exited = once(server, 'exit')
  try {
    for (let attempt = 0; ; attempt++) {
      assert.equal(server.exitCode, null, `${stage}: server exited before readiness`)
      const health = await fetch(`${origin}/api/health`, { signal: AbortSignal.timeout(1000) }).catch(() => null)
      if (health?.ok) break
      assert(attempt < 49, `${stage}: server not ready`)
      await delay(200)
    }
    const stored = sql('SELECT action_url FROM promotions WHERE id = 2')
    const relation = sql("SELECT current_database() || ':' || 'public.promotions'::regclass::oid")
    const page = await browser.newPage({ viewport: { width: 1512, height: 900 } })
    page.setDefaultTimeout(8000)
    try {
      await page.route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.origin === origin) return route.continue()
        if (url.href === officialAdvent && route.request().isNavigationRequest()) {
          return route.fulfill({ contentType: 'text/html', body: '<h1>Official Advent destination intercepted</h1>' })
        }
        return route.abort()
      })
      const legacy = await (await page.request.get(`${origin}/api/home/banner`)).json()
      const current = await page.request.get(`${origin}/api/home/v1/banner`)
      assert.equal(current.status(), versioned ? 200 : 404)
      const destinations = items => [2, 3, 4].map(id => items.find(item => item.id === id)?.actionUrl)
      const latest = versioned ? destinations((await current.json()).items) : undefined
      await page.goto(origin)
      await page.getByRole('button', { name: 'Expand 24 Days of Deals' }).click()
      const link = page.getByRole('link', { name: '24 Days of Deals: Open now', exact: true })
      const href = await link.getAttribute('href')
      await link.click()
      await page.waitForURL(new URL(href, origin).href)
      const heading = await page.getByRole('heading', { level: 1 }).innerText()
      const observed = { relation, stored, legacy: destinations(legacy), versioned: latest, href, heading }
      console.log(`${stage}: ${JSON.stringify(observed)}`)
      return observed
    } finally {
      await page.close()
    }
  } finally {
    if (server.exitCode === null && server.signalCode === null) server.kill('SIGTERM')
    await exited
  }
}

try {
  const initial = await run('f92ff65 initial', baselineBin, baselineDist, false)
  const upgraded = await run('current upgrade', currentBin, currentDist, true)
  const rollback = await run('f92ff65 rollback', baselineBin, baselineDist, false)
  sql(`UPDATE promotions SET action_url = '${localAdvent}' WHERE id = 2`)
  assert.equal(sql('SELECT action_url FROM promotions WHERE id = 2'), localAdvent)
  const repaired = await run('current recovery from intermediate URL', currentBin, currentDist, true)
  const repairedRollback = await run('f92ff65 rollback after recovery', baselineBin, baselineDist, false)

  const expected = versioned => ({
    relation: initial.relation,
    stored: officialAdvent,
    legacy: [officialAdvent, gta, cheap],
    versioned: versioned ? [localAdvent, gta, cheap] : undefined,
    href: versioned ? localAdvent : officialAdvent,
    heading: versioned ? 'Advent drops:' : 'Official Advent destination intercepted',
  })
  assert.deepEqual([initial, upgraded, rollback, repaired, repairedRollback],
    [expected(false), expected(true), expected(false), expected(true), expected(false)])
} finally {
  await browser.close()
}
