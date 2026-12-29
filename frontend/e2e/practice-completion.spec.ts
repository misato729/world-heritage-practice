import { expect, test, type Page } from '@playwright/test'

// Learning APIs are replaced with synthetic data: nothing is written to a database.
const CATEGORIES = ['fundamentals', 'japan', 'world_nature', 'world_culture', 'other']
const text = (value: string) => [{ type: 'text', text: value }]
const choice = (id: number) => ({ id, choice_label: String(id), content_blocks: text(`合成選択肢${id}`), display_order: id })
const member = {
  id: 1, name: '検証会員', email: 'member@example.test', role: 'user', paid_content_access: true,
  favorite_questions: [], membership: { status: 'active', purchased_at: null, expires_at: null },
}

async function mockApi(page: Page, user: object | null, major: string[]) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/v1/me') {
      return user ? route.fulfill({ json: { data: user } }) : route.fulfill({ status: 401, json: { error: { code: 'unauthorized', message: '' } } })
    }
    if (url.pathname === '/api/v1/questions/next') {
      const exam = Number(url.searchParams.get('exam_number'))
      const number = Number(url.searchParams.get('after_question_number')) + 1
      return route.fulfill({ json: { data: {
        id: exam * 1000 + number, exam_number: exam, question_number: number, content_blocks: text(`合成問題${number}`),
        major_category_code: major[(number - 1) % major.length], category_code: 'synthetic', choices: [1, 2, 3, 4].map(choice),
      } } })
    }
    const answer = url.pathname.match(/questions\/(\d+)\/answer$/)
    if (answer) {
      const selected = Number(route.request().postDataJSON().selected_choice_id)
      return route.fulfill({ json: { data: {
        question_id: Number(answer[1]), selected_choice_id: selected, is_correct: selected === 1, correct_choice: choice(1),
        explanation_blocks: text('合成解説'), source_text: null, answer_history_id: null,
      } } })
    }
    return route.fallback()
  })
}

async function solve(page: Page, count: number, wrong: (number: number) => boolean, last = true) {
  for (let i = 1; i <= count; i += 1) {
    const number = Number((await page.getByRole('heading', { level: 1 }).innerText()).replace('問', ''))
    await page.locator('.choices label').nth(wrong(number) ? 1 : 0).click()
    await page.getByRole('button', { name: '回答する', exact: true }).click()
    await page.getByRole('button', { name: last && i === count ? '結果を見る' : '次の問題', exact: true }).click()
    if (!last || i < count) await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(`問${number}`)
  }
}

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)

test('最後の無料模試を終えると、結果と有料範囲と解き直しを案内する', async ({ page }, info) => {
  await mockApi(page, null, CATEGORIES)
  await page.goto('/practice/3/1?grade=2')
  await expect(page.getByRole('heading', { level: 1, name: '問1', exact: true })).toBeVisible()
  await solve(page, 30, number => number % 5 === 2, false)
  // The result so far survives a reload in the middle of the exam.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: '問31', exact: true })).toBeVisible()
  await solve(page, 30, number => number % 5 === 2)

  const result = page.locator('.practice-completion')
  await expect(result.getByRole('heading', { name: '模擬試験3を解き終えました' })).toBeFocused()
  await expect(result.locator('.score')).toContainText('48 / 60問正解')
  await expect(result.locator('.score')).toContainText('80%')
  await expect(result.locator('.categories li')).toHaveCount(5)
  await expect(result).toContainText('最も低かったのは「日本の遺産」')
  await expect(result).toContainText('あと17回分')
  await expect(result).toContainText('1,020問')
  await expect(result.getByRole('link', { name: 'プレミアム会員の内容を見る' })).toHaveAttribute('href', '/premium?grade=2')
  await expect(result.getByRole('link', { name: /模擬試験4へ進む/ })).toHaveCount(0)
  await expect(result.getByRole('link', { name: '無料で会員登録' })).toBeVisible()
  expect(await noOverflow(page)).toBe(true)
  await result.screenshot({ path: info.outputPath('completion-locked.png') })

  await result.getByRole('link', { name: '間違えた12問を解き直す' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '問2', exact: true })).toBeVisible()
  await solve(page, 12, () => false)
  await expect(result.getByRole('heading', { name: '選択した問題を解き終えました' })).toBeVisible()
  await expect(result.locator('.score')).toContainText('12 / 12問正解')
  await expect(result.getByRole('link', { name: /解き直す/ })).toHaveCount(0)
})

test('次の模試を利用できる人には、購入案内ではなく次の模試を示す', async ({ page }, info) => {
  await mockApi(page, member, CATEGORIES)
  await page.goto('/practice/3/60?grade=2')
  await expect(page.getByRole('heading', { level: 1, name: '問60', exact: true })).toBeVisible()
  await solve(page, 1, () => false)
  const result = page.locator('.practice-completion')
  // The focused heading must not end up behind the sticky header.
  await expect.poll(() => result.getByRole('heading', { level: 2 }).evaluate((element) => {
    const box = element.getBoundingClientRect()
    return element.contains(document.elementFromPoint(box.left + 5, box.top + box.height / 2))
  })).toBe(true)
  await expect(result).toContainText('全60問のうち、今回このタブで解答した1問の結果です。')
  await expect(result.locator('.offer')).toHaveCount(0)
  await expect(result.getByRole('link', { name: '無料で会員登録' })).toHaveCount(0)
  await result.screenshot({ path: info.outputPath('completion-member.png') })
  await result.getByRole('link', { name: '模擬試験4へ進む' }).click()
  await expect(page).toHaveURL(/\/practice\/4\/1\?grade=2/)
})

test('途中シェアは任意で得点を表示し、閉じても演習を続行できる', async ({ page }) => {
  await mockApi(page, null, CATEGORIES)
  await page.goto('/practice/1/1?grade=2&questions=1,2')
  const share = page.getByRole('button', { name: 'ここまでの結果をシェア' })
  await expect(page.locator('.choices')).toBeVisible()
  await expect(share).toHaveCount(0)
  await solve(page, 1, () => true, false)
  await share.click()
  const dialog = page.getByRole('dialog', { name: '学習記録をシェア' })
  const image = dialog.getByRole('img')
  await expect(image).toHaveAttribute('src', /^data:image\/png/)
  const hidden = await image.getAttribute('src')
  const preview = dialog.locator('.post')
  await expect(preview).toContainText('1問解きました')
  await expect(preview).not.toContainText('正答率')
  await dialog.getByRole('checkbox').check()
  await expect(preview).toContainText('正答率0%')
  await expect(image).toHaveAttribute('src', /^data:image\/png/)
  await expect(image).not.toHaveAttribute('src', hidden!)
  await expect(dialog.getByRole('link', { name: '画像を保存' })).toHaveAttribute('download', 'heritage-practice.png')
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await dialog.getByRole('button', { name: '閉じる' }).click()
  await solve(page, 1, () => false)
  await expect(page.locator('.score')).toContainText('1 / 2問正解')
  await page.getByRole('button', { name: '結果をシェア', exact: true }).click()
  await expect(dialog.getByRole('checkbox')).not.toBeChecked()
  await expect(preview).toContainText('2問解きました')
  await expect(preview).not.toContainText('正答率')
})
