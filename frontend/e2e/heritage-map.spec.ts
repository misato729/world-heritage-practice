import { expect, test } from '@playwright/test'

for (const width of [320, 390, 1366]) {
  test(`heritage search remains usable without map tiles at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.route('https://maps.googleapis.com/**', route => route.abort())
    await page.goto('/exam-overview?grade=1')
    const mapLink = page.locator('.header-actions').getByRole('link', { name: /地図/ })
    await expect(mapLink).toBeVisible()
    await expect(mapLink).toHaveAttribute('href', '/map?grade=1')
    await mapLink.click()
    await expect(page).toHaveURL(/\/map\?grade=1$/)
    await expect(page.getByRole('heading', { name: '世界遺産マップ', exact: true })).toBeVisible()
    await expect(mapLink).toHaveAttribute('aria-current', 'page')
    const search = page.getByRole('searchbox', { name: '遺産名・国名・登録年' })
    const list = page.getByRole('region', { name: '検索結果' })
    await expect(list.getByRole('article')).toHaveCount(12)
    await page.getByRole('button', { name: /さらに表示/ }).click()
    await expect(list.getByRole('article')).toHaveCount(24)
    await search.fill('富士山 2013')
    await expect(list.getByRole('article')).toHaveCount(1)
    await expect(list.getByRole('link', { name: 'Google Maps' })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/)
    await page.getByLabel('遺産の区分').selectOption('natural')
    await expect(list).toContainText('条件に合う遺産がありません')
    await page.getByRole('button', { name: 'リセット', exact: true }).click()
    await expect(list.getByRole('article')).toHaveCount(12)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}
