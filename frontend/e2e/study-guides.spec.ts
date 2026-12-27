import { expect, test } from '@playwright/test'

for (const [code, label, path, free] of [
  ['2', '2級', '/grade2', 3],
  ['pre1', '準1級', '/pre1', 2],
  ['1', '1級', '/grade1', 1],
] as const) {
  test(`${label}の無料模試と学習ガイドは同じ級を開く`, async ({ page }) => {
    const start = page.getByRole('link', { name: label + 'の無料模試を始める', exact: true })
    const first = '/practice/1/1?grade=' + code
    await page.goto('/?grade=' + code)
    await expect(start).toHaveAttribute('href', first)
    await expect(start).toBeInViewport()
    await page.getByRole('navigation', { name: '級別の学習ガイド' })
      .getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(path)
    await expect(page).toHaveTitle(new RegExp('世界遺産検定' + label))
    await expect(start).toHaveAttribute('href', first)
    await expect(page.locator('main a[href^="/practice/"]')).toHaveCount(free + 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await start.click()
    await expect(page).toHaveURL(first)
  })
}
