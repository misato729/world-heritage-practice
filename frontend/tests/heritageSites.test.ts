import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { heritageNamesSchema } from '../shared/schemas/heritage-names.ts'
import { convertUnescoRecord, heritageSiteDataSchema } from '../shared/schemas/heritage-site.ts'

// Synthetic record in the shape of UNESCO's whc001 export; values are not real data.
const record = () => ({
  id_no: '9001', name_en: 'Sample <i>Heritage</i> Site', category: 'Cultural', date_inscribed: '1999',
  danger: '0', transboundary: '1', iso_codes: 'aa,BB', states_names: ['Alpha', 'Beta'],
  geo_point_2d: { lat: 12.3456789, lon: -98.7654321 },
})

test('UNESCO records convert to the compact map shape', () => {
  assert.deepEqual(convertUnescoRecord(record(), { 9001: ' 見本遺産 ' }), {
    id: 9001, name_en: 'Sample Heritage Site', name_ja: '見本遺産', category: 'cultural', year: 1999,
    danger: false, transboundary: true, iso_codes: ['aa', 'bb'], states_en: ['Alpha', 'Beta'], lat: 12.34568, lng: -98.76543,
  })
  assert.equal(Object.hasOwn(convertUnescoRecord(record())!, 'name_ja'), false)
  assert.equal(convertUnescoRecord({ ...record(), danger: 'True', iso_codes: null })!.danger, true)
})

test('records without a point are skipped and invalid values are rejected', () => {
  assert.equal(convertUnescoRecord({ ...record(), geo_point_2d: null }), null)
  assert.throws(() => convertUnescoRecord({ ...record(), category: 'Unknown' }))
  assert.throws(() => convertUnescoRecord({ ...record(), date_inscribed: null }))
})

test('the published map data, when present, matches the shared schema and names its license', () => {
  const file = new URL('../public/data/world-heritage-sites.json', import.meta.url)
  if (!existsSync(file)) return
  const data = heritageSiteDataSchema.parse(JSON.parse(readFileSync(file, 'utf8')))
  assert.equal(data.source.license, 'CC BY-SA 4.0')
})

test('the map key is public runtime configuration and is not written into the source', async () => {
  ;(globalThis as any).defineNuxtConfig = (config: unknown) => config
  const { default: config } = await import('../nuxt.config.ts')
  assert.equal(config.runtimeConfig.public.googleMapsApiKey, process.env.NUXT_PUBLIC_GOOGLE_MAPS_API_KEY || '')
  assert.doesNotMatch(readFileSync(new URL('../app/pages/map.vue', import.meta.url), 'utf8'), /AIza[0-9A-Za-z_-]{20,}/)
})

test('map search combines Japanese names, countries, years and site filters', async () => {
  const { indexSite, searchSites } = await import('../app/utils/heritageSearch.ts')
  const names = heritageNamesSchema.parse(JSON.parse(readFileSync(new URL('../public/data/heritage-site-names-ja.json', import.meta.url), 'utf8')))
  const raw = readFileSync(new URL('../public/data/world-heritage-sites.json', import.meta.url), 'utf8')
  const sites = heritageSiteDataSchema.parse(JSON.parse(raw)).sites.map(site => indexSite(site, names))
  assert.ok(sites.every(site => site.name_ja))
  const japan = sites.filter(site => site.iso_codes.includes('jp'))
  assert.ok(japan.length && japan.every(site => site.name_ja))
  assert.deepEqual(searchSites(sites, '日本', 'natural', false, false), japan.filter(site => site.category === 'natural'))
  assert.deepEqual(searchSites(sites, '富士山 ２０１３', 'cultural', false, false).map(site => site.id), [1418])
  assert.equal(searchSites(sites, '富士山', 'natural', false, false).length, 0)
  assert.deepEqual(searchSites(sites, '', '', true, true), sites.filter(site => site.danger && site.transboundary))
  assert.deepEqual(searchSites(sites, 'himeji', '', false, false).map(site => site.id), [661])
})
