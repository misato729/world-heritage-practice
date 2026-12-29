import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { heritageSummary } from '../scripts/heritageSummary.ts'
import { japanDetails, criteriaLabels } from '../shared/japanDetails.ts'

test('Japanese heritage pages cover the index, sitemap and related links', () => {
  const { japan } = heritageSummary()
  const xml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
  const urls = [...xml.matchAll(/<loc>https:\/\/world-heritage\.misato-lab\.com\/heritage\/(\d+)<\/loc>/g)]
  const ids = japan.map(site => String(site.id)).sort()
  assert.deepEqual(Object.keys(japanDetails).sort(), ids)
  assert.deepEqual(urls.map(match => match[1]).sort(), ids)
  for (const site of japan) {
    const detail = japanDetails[site.id]!
    assert.ok(detail.location && detail.highlight && detail.study && detail.value)
    assert.ok(detail.related !== site.id && japanDetails[detail.related])
    assert.ok(detail.criteria.length && new Set(detail.criteria).size === detail.criteria.length)
    for (const key of detail.criteria) {
      assert.ok(criteriaLabels[key])
      assert.equal(['vii', 'viii', 'ix', 'x'].includes(key), site.category === 'natural')
    }
  }
})
