import { readFileSync } from 'node:fs'
import { heritageSiteDataSchema } from '../shared/schemas/heritage-site.ts'
import { heritageNamesSchema } from '../shared/schemas/heritage-names.ts'

// Only ship the small public summary in page chunks. Keep the full search index on demand.
export function heritageSummary() {
  const read = (file: string) => JSON.parse(readFileSync(new URL('../public/data/' + file, import.meta.url), 'utf8'))
  const { sites, source } = heritageSiteDataSchema.parse(read('world-heritage-sites.json'))
  const names = heritageNamesSchema.parse(read('heritage-site-names-ja.json'))
  const japan = sites.filter(site => site.iso_codes.includes('jp'))
    .sort((a, b) => a.year - b.year || a.id - b.id)
    .map(({ id, year, category, transboundary, name_en }) => {
      const name = names[id]?.[0]
      if (!name) throw new Error('Missing Japanese site name: ' + id)
      return { id, name, year, category, transboundary, name_en }
    })
  return { total: sites.length, source, japan }
}
