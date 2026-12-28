import { expect, test, type Page } from '@playwright/test'

// Learning APIs are replaced with synthetic data: nothing is written to a database.
const text = (value: string) => [{ type: 'text', text: value }]
const choice = (id: number, value: string) => ({ id, choice_label: String(id), content_blocks: text(value), display_order: id })

async function mockApi(page: Page, stem: string, explanation: string) {
  const choices = ['姫路城', '厳島神社', '合成選択肢3', '合成選択肢4'].map((value, index) => choice(index + 1, stem.includes('制度') ? `合成${index}` : value))
  await page.route('https://maps.googleapis.com/**', route => route.abort())
  await page.route('**/api/v1/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/api/v1/me') return route.fulfill({ status: 401, json: { error: { code: 'unauthorized', message: '' } } })
    if (pathname === '/api/v1/questions/next') {
      return route.fulfill({ json: { data: {
        id: 1001, exam_number: 1, question_number: 1, content_blocks: text(stem), major_category_code: 'japan', category_code: 'synthetic', choices,
      } } })
    }
    if (pathname.endsWith('/answer')) {
      return route.fulfill({ json: { data: {
        question_id: 1001, selected_choice_id: 2, is_correct: false, correct_choice: choices[0],
        explanation_blocks: text(explanation), source_text: null, answer_history_id: null,
      } } })
    }
    return route.fallback()
  })
}

async function answer(page: Page) {
  await page.goto('/practice/1/1?grade=2')
  await expect(page.getByRole('heading', { level: 1, name: '問1', exact: true })).toBeVisible()
  await expect(page.locator('.heritage-map-links')).toHaveCount(0)
  await page.locator('.choices label').nth(1).click()
  await page.getByRole('button', { name: '回答する', exact: true }).click()
}

for (const width of [320, 390, 1366]) {
  test(`解説から、出てきた遺産の地図を別タブで開ける ${width}px`, async ({ page, context }, info) => {
    await page.setViewportSize({ width, height: 844 })
    await mockApi(page, '白鷺城とも呼ばれる城はどれか。', '姫路城は1993年の登録。『「神宿る島」宗像・沖ノ島と関連遺産群』は2017年。')
    await answer(page)
    const links = page.locator('.heritage-map-links').getByRole('link')
    await expect(links).toHaveCount(3)
    await expect(links.nth(0)).toHaveAttribute('href', '/map?site=661&grade=2')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.locator('.answer-result').screenshot({ path: info.outputPath('links.png') })

    await context.route('https://maps.googleapis.com/**', route => route.abort())
    const opened = context.waitForEvent('page')
    await links.nth(0).click()
    const map = await opened
    await map.setViewportSize({ width, height: 844 })
    const list = map.getByRole('region', { name: '検索結果' })
    await expect(map.locator('.map-selected')).toContainText('「姫路城」を表示しています')
    await expect(list.getByRole('article')).toHaveCount(1)
    await expect(list).toContainText('姫路城')
    expect(await map.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await map.screenshot({ path: info.outputPath('map.png') })
    await map.getByRole('button', { name: 'すべての遺産を表示' }).click()
    await expect(list.getByRole('article')).toHaveCount(25)
    // The answer stays open in the first tab.
    await expect(page.getByRole('heading', { name: '解答解説' })).toBeVisible()
  })
}

test('遺産が出てこない問題では、地図全体への入口を示す', async ({ page }) => {
  await mockApi(page, '制度の説明はどれか。', '締約国が推薦する。')
  await answer(page)
  const links = page.locator('.heritage-map-links').getByRole('link')
  await expect(links).toHaveCount(1)
  await expect(links).toHaveAttribute('href', '/map?grade=2')
})
