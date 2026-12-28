import type { HeritageNames } from '../../shared/schemas/heritage-names'
import type { HeritageSite } from '../../shared/schemas/heritage-site'

const regions = new Intl.DisplayNames(['ja'], { type: 'region' })
export function siteCountries(site: HeritageSite) {
  return (site.iso_codes.length ? site.iso_codes.map(code => regions.of(code.toUpperCase())) : site.states_en).join('、')
}
const fold = (value: string) => value.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function indexSite(site: HeritageSite, names: HeritageNames = {}) {
  const known = names[String(site.id)] ?? []
  const name_ja = site.name_ja || known[0]
  const search = fold([name_ja, ...known, site.name_en, siteCountries(site), ...site.states_en, site.year].join(' '))
  return { ...site, name_ja, search }
}
export function searchSites(sites: ReturnType<typeof indexSite>[], query: string, category: string, danger: boolean, cross: boolean) {
  const words = fold(query).trim().split(/\s+/)
  return sites.filter(site => (!category || category === site.category) && (!danger || site.danger)
    && (!cross || site.transboundary) && words.every(word => site.search.includes(word)))
}
