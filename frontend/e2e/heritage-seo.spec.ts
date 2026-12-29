import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: false })

for (const width of [320, 1366]) {
  test(`heritage index and map are readable before hydration at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/heritage-japan', '/map', '/heritage/661', '/heritage/1484']) {
      await page.goto(path + '?grade=1')
      const url = 'https://world-heritage.misato-lab.com' + path
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
      await expect(page.locator('main h1')).toHaveCount(1)
      if (path === '/heritage-japan') {
        await expect(page.getByRole('table').getByRole('link', { name: '姫路城', exact: true })).toHaveAttribute('href', /^\/heritage\/661(\?grade=1)?$/)
        await expect(page.getByRole('link', { name: '姫路城を地図で見る' })).toHaveAttribute('href', /\/map\?site=661(&grade=1)?$/)
        await expect(page.locator('tbody tr')).toHaveCount(27)
      } else if (path.startsWith('/heritage/')) {
        await expect(page.getByRole('heading', { name: '登録基準' })).toBeVisible()
        await expect(page.locator('main dt')).toHaveCount(2)
        await expect(page.getByRole('link', { name: /比べて覚える/ })).toBeVisible()
      } else {
        await expect(page.getByRole('link', { name: /日本の世界遺産.*登録年順/ })).toBeVisible()
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}
