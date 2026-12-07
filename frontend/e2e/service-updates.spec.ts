import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

test('administrators manage news shared by every grade, preserving unrelated drafts', async ({ page, browser, baseURL }) => {
  const login = await page.request.post('/api/auth/sign-in/email', {
    headers: { Origin: baseURL! },
    data: { email: 'updates-admin@example.test', password: process.env.EXAM_E2E_ADMIN_PASSWORD },
  })
  expect(login.ok()).toBe(true)
  await page.goto('/admin/updates')
  const date = page.getByLabel('日付', { exact: true })
  const content = page.getByLabel('内容', { exact: true })
  const title = '検証用 ' + randomUUID()
  await date.fill('2028-02-29')
  await content.fill(title)
  await page.getByRole('button', { name: '保存', exact: true }).click()
  const row = page.getByRole('listitem').filter({ hasText: title })
  await row.getByRole('button', { name: '編集', exact: true }).click()
  const edited = title + '\n変更後'
  await content.fill(edited)
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(row.locator('p.update-content')).toHaveText(edited)
  const visitor = await browser.newContext({ baseURL, viewport: page.viewportSize() || undefined })
  try {
    const home = await visitor.newPage()
    for (const grade of ['1', 'pre1', '2']) {
      await home.goto('/?grade=' + grade)
      const news = home.getByRole('region', { name: '更新履歴' })
      await expect(news.locator('li').first()).toContainText(edited)
      const fits = await news.evaluate(el => el.scrollWidth <= el.clientWidth)
      expect(fits).toBe(true)
    }
    await content.fill('編集中の別のお知らせ')
    await row.getByRole('button', { name: '削除', exact: true }).click()
    await row.getByRole('button', { name: 'キャンセル', exact: true }).click()
    await row.getByRole('button', { name: '削除', exact: true }).click()
    await row.getByRole('button', { name: '削除する', exact: true }).click()
    await expect(row).toHaveCount(0)
    await expect(content).toHaveValue('編集中の別のお知らせ')
    await home.reload()
    const news = home.getByRole('region', { name: '更新履歴' })
    await expect(news.locator('time').first()).toBeVisible()
    await expect(news).not.toContainText(title)
  } finally {
    await visitor.close()
  }
})

test('home shows the latest ten updates and expands the rest on demand', async ({ page }) => {
  const items = Array.from({ length: 22 }, (_, i) => ({
    id: 22 - i, published_on: '2026-12-01', content: `お知らせ ${22 - i}`,
  }))
  let count = items.length
  await page.route('**/api/v1/updates', route => route.fulfill({ json: { data: items.slice(0, count) } }))
  await page.goto('/')
  const news = page.getByRole('region', { name: '更新履歴' })
  const rows = news.locator('li p')
  const more = news.getByRole('button', { name: 'さらに表示' })
  await expect(rows).toHaveText(items.slice(0, 10).map(item => item.content))
  await more.click()
  await expect(rows).toHaveText(items.map(item => item.content))
  await expect(more).toHaveCount(0)
  count = 10
  await page.reload()
  await expect(rows).toHaveCount(10)
  await expect(more).toHaveCount(0)
})
