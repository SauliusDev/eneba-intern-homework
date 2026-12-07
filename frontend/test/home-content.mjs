// Run against a built storefront: node frontend/test/home-content.mjs http://localhost:4287
// Requires Playwright and Chrome. Set PLAYWRIGHT_MODULE to its index.mjs if installed outside the repo.
// Optionally pass an origin serving the previous frontend and API to verify both upgrade orders.
import assert from 'node:assert/strict'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const origin = process.argv[2] ?? 'http://localhost:4287'
const oldAPI = process.argv[3]
const names = ['banner', 'links/shortcuts', 'section/top-up', 'best-sellers', 'section/game', 'links/egift',
  'section/gift-card', 'links/upcoming', 'genres']

function fixture(name, revision) {
  const title = `Fixture ${revision}: ${name}`
  const href = index => `/store?fixture=${revision}-${name}-${index}`
  const artwork = index => `/eneba-home/shortcuts/1.svg?fixture=${revision}-${name}-${index}`
  const product = index => ({
    slug: `${name}-${index}`, title: `${title} product ${index}`, href: href(index), artwork: artwork(index),
    platform: 'Steam', region: 'GLOBAL', bestOfferId: index, priceCents: 100, retailCents: 200,
  })
  if (name === 'banner') {
    return { title, items: [1, 2].map(id => ({
      id, headline: `${title} promotion ${id}`, actionLabel: 'Browse', actionUrl: href(id),
      artwork: artwork(id), previewArtwork: artwork(`preview-${id}`),
    })) }
  }
  if (name.startsWith('links/')) {
    return { title, actionUrl: href('all'), items: [{ label: `${title} link`, href: href(1), artwork: artwork(1) }] }
  }
  if (name === 'genres') {
    return { title, initialCount: revision === 1 ? 1 : 2, items: [1, 2, 3].map(index => ({
      slug: `genre-${index}`, label: `${title} genre ${index}`, count: revision + index,
      href: href(index), artwork: artwork(index),
    })) }
  }
  return { title, actionUrl: href('all'), items: [product(1)],
    ...(name === 'best-sellers' ? { moreItems: [product(2), product(3)] } : {}) }
}

async function attribute(locator, name, value) {
  assert.equal(await locator.getAttribute(name), value)
}

async function assertContent(page, action, revision) {
  for (const name of names) {
    const data = fixture(name, revision)
    const item = data.items[0]
    if (name === 'banner') {
      const promotion = page.locator('.home-promotions')
      await promotion.getByRole('heading', { name: data.title }).waitFor()
      await attribute(promotion.getByRole('link', { name: `${item.headline}: ${item.actionLabel}` }), 'href', item.actionUrl)
      await attribute(promotion.locator('.promo-art-full').first(), 'src', item.artwork)
      await attribute(promotion.locator('.promo-art-preview').first(), 'src', item.previewArtwork)
      continue
    }
    const block = page.getByRole('region', { name: data.title, exact: true })
    await block.waitFor()
    if (name !== 'links/shortcuts') await block.getByRole('heading', { name: data.title, exact: true }).waitFor()
    if (name === 'genres') {
      assert.equal(await block.locator('.home-directory a').count(), data.initialCount)
      const tile = block.getByRole('link', { name: `${item.count} listings ${item.label}` })
      await attribute(tile, 'href', item.href)
      await attribute(tile.locator('img'), 'src', item.artwork)
      await action(block.getByRole('button', { name: 'Load more' }))
      const firstRevealed = data.items[data.initialCount]
      await page.waitForFunction(label => document.activeElement.textContent.includes(label), firstRevealed.label)
      assert.equal(await block.locator('.home-directory a').count(), 3)
      continue
    }
    if (name.startsWith('links/')) {
      const link = block.getByRole('link', { name: item.label })
      await attribute(link, 'href', item.href)
      if (name === 'links/shortcuts') {
        assert.match(await link.locator('.shortcut-icon').getAttribute('style'), new RegExp(`fixture=${revision}-links/shortcuts-1`))
      } else {
        await attribute(link.locator('img'), 'src', item.artwork)
      }
    } else {
      const card = block.getByRole('link', { name: item.title, exact: name !== 'section/top-up' }).first()
      await attribute(card, 'href', item.href)
      await attribute(card.locator('img'), 'src', item.artwork)
      if (name === 'best-sellers') {
        const more = block.getByRole('button', { name: 'See more' })
        await attribute(more, 'aria-expanded', 'false')
        assert.equal(await block.getByRole('heading', { name: data.moreItems[0].title }).count(), 0)
        await action(more)
        for (const product of data.moreItems) {
          await block.getByRole('heading', { name: product.title, exact: true }).waitFor()
          await attribute(block.getByRole('link', { name: product.title, exact: true }), 'href', product.href)
        }
        assert.equal(await block.locator('.product-card').count(), 3)
      }
    }
    await attribute(block.getByRole('link', { name: /Show all/ }), 'href', data.actionUrl)
    if (name === 'best-sellers') {
      await action(block.getByRole('button', { name: 'See less' }))
      assert.equal(await block.locator('.product-card').count(), 1)
    }
  }
}

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome' })
try {
  for (const width of [1512, 375]) {
    const touch = width === 375
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: touch, hasTouch: touch })
    page.setDefaultTimeout(6000)
    const action = element => touch ? element.tap() : element.click()
    const landing = page.locator('.home-landing')
    let revision = 1
    let state = 'loading'
    let release
    const gate = new Promise(resolve => { release = resolve })
    const legacyRequests = []
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      if (!url.pathname.startsWith('/api/home/')) return route.continue()
      if (state === 'legacy') {
        if (!url.pathname.startsWith('/api/home/v1/')) legacyRequests.push(url.pathname)
        return route.fulfill({ response: await route.fetch({ url: oldAPI + url.pathname }) })
      }
      if (!url.pathname.startsWith('/api/home/v1/')) {
        legacyRequests.push(url.pathname)
        return route.abort()
      }
      if (state === 'loading') await gate
      if (state === 'error') return route.fulfill({ status: 503, json: { error: 'Fixture service unavailable.' } })
      const data = fixture(url.pathname.slice('/api/home/v1/'.length), revision)
      return route.fulfill({ json: state === 'empty' ? { ...data, items: [], moreItems: [] } : data })
    })

    await page.goto(origin)
    assert.equal(await landing.getByRole('status', { name: '' }).count(), names.length)
    assert.match(await landing.innerText(), /Loading featured promotions/)
    assert.match(await landing.innerText(), /Loading categories/)
    state = 'ready'
    release()
    const script = page.locator('script[type="module"][src]')
    const asset = await script.first().getAttribute('src')
    assert.match(asset, /\/assets\/index-.*\.js$/)
    await assertContent(page, action, revision)
    console.log(`PASS ${width} loading and metadata across ${names.length} blocks`)

    revision = 2
    await page.reload()
    await attribute(script.first(), 'src', asset)
    await assertContent(page, action, revision)
    assert.equal(await landing.getByText('Fixture 1:', { exact: false }).count(), 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    console.log(`PASS ${width} changed fixture content and unchanged production asset ${asset}`)

    state = 'error'
    await page.reload()
    await landing.getByRole('alert').nth(names.length - 1).waitFor()
    assert.equal(await landing.getByRole('alert').count(), names.length)
    assert.equal(await landing.getByRole('button', { name: 'Try again' }).count(), names.length)
    assert.deepEqual(legacyRequests, [])
    state = 'ready'
    await action(landing.getByRole('alert').first().getByRole('button', { name: 'Try again' }))
    await landing.getByRole('heading', { name: fixture('banner', revision).title }).waitFor()
    assert.equal(await landing.getByRole('alert').count(), names.length - 1)
    console.log(`PASS ${width} independent errors, no fallback on 503, and retry`)

    state = 'empty'
    await page.reload()
    await landing.locator('.load-state').nth(names.length - 1).waitFor()
    assert.equal(await landing.getByText('No promotions available.').count(), 1)
    assert.equal(await landing.getByText('No links available.').count(), 3)
    assert.equal(await landing.getByText('No products available.').count(), 4)
    assert.equal(await landing.getByRole('button', { name: /See more|Load more/ }).count(), 0)
    assert.equal(await landing.locator('.product-card, .link-rail-scroll a, .home-directory a, .promo-panel').count(), 0)
    console.log(`PASS ${width} empty responses across ${names.length} blocks`)

    if (oldAPI) {
      state = 'legacy'
      await page.reload()
      await landing.locator('.home-directory a').first().waitFor()
      await landing.locator('.promo-link').first().waitFor()
      await landing.getByRole('link', { name: 'Games', exact: true }).waitFor()
      await landing.getByRole('link', { name: 'Show all: Recommended for you' }).waitFor()
      await landing.locator('.home-link-upcoming a').first().waitFor()
      await landing.getByRole('link', { name: 'Show all: Best selling gift cards' }).waitFor()
      assert(legacyRequests.includes('/api/home/genres') && legacyRequests.includes('/api/home/best-sellers'))
      assert.deepEqual(new Set(legacyRequests), new Set(names.map(name => `/api/home/${name}`)))
      const tile = landing.locator('.home-directory a').first()
      assert.match(await tile.getAttribute('href'), /^\/category\/[^/]+$/)
      assert.equal(await landing.getByRole('alert').count(), 0)
      console.log(`PASS ${width} current frontend with previous API`)
    }
    await page.close()

    if (oldAPI) {
      const older = await browser.newPage({ viewport: { width, height: 900 }, isMobile: touch, hasTouch: touch })
      older.setDefaultTimeout(6000)
      const legacyPaths = new Set()
      await older.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== oldAPI) return route.abort()
        if (!url.pathname.startsWith('/api/')) return route.continue()
        legacyPaths.add(url.pathname)
        return route.fulfill({ response: await route.fetch({ url: origin + url.pathname + url.search }) })
      })
      await older.goto(oldAPI)
      await older.locator('.home-directory a').first().waitFor()
      await older.locator('.promo-link').first().waitFor()
      await older.getByRole('region', { name: 'Upcoming games', exact: true }).getByRole('link', { name: 'Show all' }).waitFor()
      const recommended = older.getByRole('region', { name: 'Recommended for you' })
      const expand = recommended.getByRole('button', { name: 'See more' })
      await (touch ? expand.tap() : expand.click())
      await recommended.locator('.recommendations-more .product-card').first().waitFor()
      assert.deepEqual(legacyPaths, new Set([...names.map(name => `/api/home/${name}`), '/api/products']))
      console.log(`PASS ${width} previous frontend with current API`)
      await older.close()
    }
  }
} finally {
  await browser.close()
}
