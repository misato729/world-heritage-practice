import { expect, test } from '@playwright/test'

test('daily question fits the home page and grades once without login', async ({ page }) => {
  let submissions = 0
  page.on('request', req => {
    if (req.method() === 'POST' && new URL(req.url()).pathname === '/api/v1/daily-question') submissions++
  })
  await page.goto('/?grade=2')
  const section = page.locator('#daily-question')
  const choices = section.locator('.answers button')
  await expect(choices).toHaveCount(4)
  await expect(section.locator('.feedback')).toHaveCount(0)
  await expect(choices.first()).toBeVisible()
  await choices.first().click()
  await expect(section.locator('.feedback strong')).toBeVisible()
  await expect(section.locator('.feedback small')).toBeVisible()
  await expect(section.locator('button:disabled')).toHaveCount(4)
  expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  expect(submissions).toBe(1)
})
