// Convert a JSON export of UNESCO's "World Heritage List" open dataset (whc001)
// into the compact file served to the map page.
//
//   npm run heritage:import -- <export.json> <retrieved-on YYYY-MM-DD>
//
// Optional Japanese names: content/heritage-site-names-ja.json as { "<id_no>": "<名称>" }.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { convertUnescoRecord, heritageSiteDataSchema } from '../shared/schemas/heritage-site.ts'

const [input, retrievedOn] = process.argv.slice(2)
if (!input || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedOn ?? '')) {
  console.error('usage: npm run heritage:import -- <export.json> <retrieved-on YYYY-MM-DD>')
  process.exit(2)
}
const output = fileURLToPath(new URL('../public/data/world-heritage-sites.json', import.meta.url))
const namesPath = fileURLToPath(new URL('../../content/heritage-site-names-ja.json', import.meta.url))
const namesJa = existsSync(namesPath) ? JSON.parse(readFileSync(namesPath, 'utf8')) : {}

const parsed = JSON.parse(readFileSync(input, 'utf8'))
const records = Array.isArray(parsed) ? parsed : parsed.results
if (!Array.isArray(records)) throw new Error('export must be a JSON array of records')

const sites = []
const withoutPoint = []
for (const record of records) {
  const site = convertUnescoRecord(record, namesJa)
  if (site) sites.push(site)
  else withoutPoint.push(record.id_no)
}
sites.sort((a, b) => a.id - b.id)

const data = heritageSiteDataSchema.parse({
  source: {
    title: 'World Heritage List',
    publisher: 'UNESCO',
    url: 'https://data.unesco.org/explore/dataset/whc001/',
    license: 'CC BY-SA 4.0',
    license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    retrieved_on: retrievedOn,
  },
  sites,
})
mkdirSync(dirname(output), { recursive: true })
writeFileSync(output, `${JSON.stringify(data)}\n`)

const count = key => sites.filter(site => site[key]).length
const byCategory = Object.fromEntries(['cultural', 'natural', 'mixed'].map(c => [c, sites.filter(site => site.category === c).length]))
console.log(JSON.stringify({
  records: records.length, sites: sites.length, without_point: withoutPoint, by_category: byCategory,
  danger: count('danger'), transboundary: count('transboundary'), name_ja: count('name_ja'),
  without_iso_code: sites.filter(site => !site.iso_codes.length).length,
}, null, 2))
