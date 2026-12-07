// Run against a built storefront: node frontend/test/campaign-guides.mjs http://localhost:4287 [capture-directory]
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const origin = process.argv[2] ?? 'http://localhost:4287'
const captures = process.argv[3]
if (captures) await mkdir(captures, { recursive: true })

const advent = '/promo/eneba-advent-calendar'
const dawn = '/promo/warhammer-game-keys'
const dawnCatalog = '/store/games?type=game&q=Warhammer%2040%2C000%3A%20Dawn%20of%20War%20IV'
const guides = [
  { id: 'advent-gift-guide', path: advent, heading: 'Find the perfect gift', links: [
    ['Browse Eneba Gift Cards', '/store/eneba-gift-cards'],
    ['Browse gaming gift cards', '/store/gaming-gift-cards'],
    ['Browse games under €10', '/store/games?maxPrice=1000&sort=price'],
  ] },
  { id: 'advent-digital-ideas', path: advent, heading: 'Digital gift ideas', links: [
    ['Steam Wallet Gift Card $10', '/game/steam-wallet-10-usd'],
    ['Nintendo eShop Gift Card $20', '/game/nintendo-eshop-20-usd'],
    ['Portal 2', '/game/portal-2'],
  ] },
  { id: 'dawn-universe', path: dawn, heading: 'More from the 40K Universe', links: [
    ['Browse Dawn of War IV demo listings', dawnCatalog],
    ['Dawn of War on Eneba', 'https://www.eneba.com/steam-warhammer-40-000-dawn-of-war-goty-steam-key-global'],
    ['Boltgun on Eneba', 'https://www.eneba.com/steam-warhammer-40-000-boltgun-pc-steam-key-global'],
    ['Darktide on Eneba', 'https://www.eneba.com/steam-warhammer-40-000-darktide-pc-steam-key-global'],
  ] },
]

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome' })
try {
  for (const width of [1512, 375]) {
    const touch = width === 375
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: touch, hasTouch: touch })
    page.setDefaultTimeout(6000)
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    for (const { id, path, heading, links } of guides) {
      await page.goto(origin + path)
      const guide = page.getByRole('region', { name: heading, exact: true })
      await guide.getByRole('heading', { name: heading, level: 2, exact: true }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      const layout = await guide.evaluate(section => ({
        size: document.documentElement.scrollWidth,
        width: section.getBoundingClientRect().width,
        links: Array.from(section.querySelectorAll('a'), a => a.getBoundingClientRect().toJSON()),
      }))
      assert.equal(layout.size, width)
      assert.equal(layout.width, touch ? 335 : 1200)
      assert(layout.links.every(link => link.height >= 44 && link.left >= 0 && link.right <= width))
      assert(touch ? layout.links[0].bottom <= layout.links[1].top : layout.links[0].top === layout.links[1].top)
      if (captures) await guide.screenshot({ path: join(captures, `${id}-${width}.png`) })

      for (const [label, href] of links) {
        const link = guide.getByRole('link', { name: label, exact: true })
        assert.equal(await link.getAttribute('href'), href)
        if (!href.startsWith('/')) continue
        await (touch ? link.tap() : link.click())
        await page.waitForURL(origin + href)
        if (href.startsWith('/game/')) await page.locator('#seller-offers .offer').first().waitFor()
        else await page.locator('.catalog-layout .product-card').first().waitFor()
        await page.goBack()
      }
      console.log(`PASS ${width} ${heading}: responsive section and ${links.length} destinations`)
    }
    await page.close()
  }
} finally {
  await browser.close()
}
