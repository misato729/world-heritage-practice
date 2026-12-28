import type { HeritageSite } from '../../shared/schemas/heritage-site'

const names: Record<number, string> = {
  660: '法隆寺地域の仏教建造物', 661: '姫路城', 662: '屋久島', 663: '白神山地',
  688: '古都京都の文化財', 734: '白川郷・五箇山の合掌造り集落', 775: '原爆ドーム',
  776: '厳島神社', 870: '古都奈良の文化財', 913: '日光の社寺',
  972: '琉球王国のグスク及び関連遺産群', 1142: '紀伊山地の霊場と参詣道',
  1193: '知床', 1246: '石見銀山遺跡とその文化的景観', 1277: '平泉',
  1321: 'ル・コルビュジエの建築作品', 1362: '小笠原諸島', 1418: '富士山',
  1449: '富岡製糸場と絹産業遺産群', 1484: '明治日本の産業革命遺産',
  1495: '長崎と天草地方の潜伏キリシタン関連遺産', 1535: '「神宿る島」宗像・沖ノ島と関連遺産群',
  1574: '奄美大島、徳之島、沖縄島北部及び西表島', 1593: '百舌鳥・古市古墳群',
  1632: '北海道・北東北の縄文遺跡群', 1698: '佐渡島の金山', 1757: '飛鳥・藤原の宮都',
}
const regions = new Intl.DisplayNames(['ja'], { type: 'region' })
export function siteCountries(site: HeritageSite) {
  return (site.iso_codes.length ? site.iso_codes.map(code => regions.of(code.toUpperCase())) : site.states_en).join('、')
}
const fold = (value: string) => value.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function indexSite(site: HeritageSite) {
  const name_ja = site.name_ja || names[site.id]
  const search = fold([name_ja, site.name_en, siteCountries(site), ...site.states_en, site.year].join(' '))
  return { ...site, name_ja, search }
}
export function searchSites(sites: ReturnType<typeof indexSite>[], query: string, category: string, danger: boolean, cross: boolean) {
  const words = fold(query).trim().split(/\s+/)
  return sites.filter(site => (!category || category === site.category) && (!danger || site.danger)
    && (!cross || site.transboundary) && words.every(word => site.search.includes(word)))
}
