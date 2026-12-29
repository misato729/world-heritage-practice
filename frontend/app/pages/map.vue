<script setup lang="ts">
import { indexSite, searchSites, siteCountries as countries } from '../utils/heritageSearch'
import {
  HERITAGE_CATEGORIES, HERITAGE_CATEGORY_LABELS, heritageSiteDataSchema,
  type HeritageCategory, type HeritageSite, type HeritageSiteData,
} from '../../shared/schemas/heritage-site'
import type { HeritageNames } from '../../shared/schemas/heritage-names'

const detailIds = new Set(mapSummary.japan.map(site => site.id))
const total = mapSummary.total.toLocaleString('ja-JP')
const title = `世界遺産マップ｜世界の${total}件を国名・登録年で検索｜${SITE.name}`
const description = `世界遺産${total}件を地図と一覧で紹介。日本語名・英名・国名・登録年で検索し、文化遺産・自然遺産・複合遺産や危機遺産に絞って位置を確認できます。`
useHeritageSeo('/map', '世界遺産マップ', title, description)

const CATEGORY_COLORS: Record<HeritageCategory, string> = { cultural: '#b45309', natural: '#15803d', mixed: '#6d28d9' }
const DANGER_COLOR = '#dc2626'

const apiKey = useRuntimeConfig().public.googleMapsApiKey as string
const mapElement = ref<HTMLElement | null>(null)
const data = shallowRef<HeritageSiteData | null>(null)
const names = shallowRef<HeritageNames>({})
// loading → ready, or one of the notices below.
const state = ref<'loading' | 'ready' | 'no-data' | 'no-key' | 'map-error'>('loading')

const counts = computed(() => HERITAGE_CATEGORIES.map(category => ({
  category, label: HERITAGE_CATEGORY_LABELS[category], color: CATEGORY_COLORS[category],
  count: data.value?.sites.filter(site => site.category === category).length ?? 0,
})))
const dangerCount = computed(() => data.value?.sites.filter(site => site.danger).length ?? 0)

const query = ref('')
const category = ref('')
const danger = ref(false)
const cross = ref(false)
const PAGE_SIZE = 25
const limit = ref(PAGE_SIZE)
const indexed = computed(() => (data.value?.sites ?? []).map(site => indexSite(site, names.value)))
// A link from an explanation (/map?site=<id>) shows that site alone until the reader searches or resets.
const route = useRoute()
const selectedId = ref<number | null>(null)
const selected = computed(() => indexed.value.find(site => site.id === selectedId.value))
const results = computed(() => selected.value
  ? [selected.value]
  : searchSites(indexed.value, query.value, category.value, danger.value, cross.value))
watch([query, category, danger, cross], () => { selectedId.value = null })
const nextCount = computed(() => Math.min(PAGE_SIZE, results.value.length - limit.value))
let focusSite: ((site: HeritageSite) => void) | undefined
let resetView: (() => void) | undefined
function clearSearch() {
  query.value = category.value = ''
  danger.value = cross.value = false
  selectedId.value = null
  resetView?.()
}
watch(results, () => { limit.value = PAGE_SIZE })

function loadGoogleMaps(key: string): Promise<any> {
  const w = window as any
  if (w.google?.maps?.importLibrary) return Promise.resolve(w.google.maps)
  w.__heritageMapLoader ??= new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error('maps timeout')), 15000)
    w.__heritageMapReady = () => { clearTimeout(timeout); resolve(w.google.maps) }
    const script = document.createElement('script')
    const query = new URLSearchParams({ key, v: 'weekly', loading: 'async', language: 'ja', region: 'JP', callback: '__heritageMapReady' })
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`
    script.async = true
    script.onerror = () => { w.__heritageMapLoader = undefined; reject(new Error('maps script')) }
    document.head.append(script)
  })
  return w.__heritageMapLoader
}

function infoContent(site: HeritageSite) {
  const root = document.createElement('div')
  root.className = 'heritage-info'
  const add = (tag: string, text: string, className?: string) => {
    const element = document.createElement(tag)
    element.textContent = text
    if (className) element.className = className
    root.append(element)
    return element
  }
  add('strong', site.name_ja ?? site.name_en)
  if (site.name_ja) add('span', site.name_en, 'heritage-info-sub')
  add('span', countries(site))
  add('span', `${HERITAGE_CATEGORY_LABELS[site.category]}・${site.year}年登録${site.transboundary ? '・国境を越える遺産' : ''}`)
  if (site.danger) add('span', '危機遺産リスト記載', 'heritage-info-danger')
  if (detailIds.has(site.id)) {
    const detail = add('a', '登録理由と見どころ') as HTMLAnchorElement
    detail.href = `/heritage/${site.id}`
    if (typeof route.query.grade === 'string') detail.search = new URLSearchParams({ grade: route.query.grade }).toString()
  }
  const link = add('a', 'UNESCOの紹介ページ（英語）') as HTMLAnchorElement
  link.href = `https://whc.unesco.org/en/list/${site.id}`
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  return root
}

let active = true
let dispose: (() => void) | undefined
const authFailed = () => { state.value = 'map-error' }
onBeforeUnmount(() => {
  active = false
  dispose?.()
  if ((window as any).gm_authFailure === authFailed) delete (window as any).gm_authFailure
})

onMounted(async () => {
  // The page is prerendered, so the query is known only in the browser.
  watch(() => route.query.site, (site) => { selectedId.value = Number(site) || null }, { immediate: true })
  try {
    const [sites, japanese] = await Promise.all([
      $fetch('/data/world-heritage-sites.json', { baseURL: '/' }),
      loadHeritageNames().catch(() => ({})),
    ])
    names.value = japanese
    data.value = heritageSiteDataSchema.parse(sites)
  } catch {
    state.value = 'no-data'
    return
  }
  if (!active) return
  if (!apiKey) { state.value = 'no-key'; return }
  try {
    ;(window as any).gm_authFailure = authFailed
    const maps = await loadGoogleMaps(apiKey)
    await maps.importLibrary('maps')
    await maps.importLibrary('core')
    if (!active || !mapElement.value) return
    const map = new maps.Map(mapElement.value, {
      center: { lat: 25, lng: 60 }, zoom: 2, minZoom: 2,
      streetViewControl: false, mapTypeControl: false, fullscreenControl: true, gestureHandling: 'cooperative',
    })
    const info = new maps.InfoWindow()
    const sites = new Map(indexed.value.map(site => [site.id, site]))
    const show = (site: HeritageSite) => {
      info.setContent(infoContent(site))
      info.setPosition({ lat: site.lat, lng: site.lng })
      info.open({ map, shouldFocus: false })
    }
    focusSite = site => {
      map.setZoom(10)
      map.panTo({ lat: site.lat, lng: site.lng })
      show(site)
      mapElement.value?.scrollIntoView({ block: 'center' })
    }
    resetView = () => {
      info.close()
      map.setCenter({ lat: 25, lng: 60 })
      map.setZoom(2)
    }
    for (const site of sites.values()) {
      map.data.add({ id: site.id, geometry: new maps.LatLng(site.lat, site.lng) })
    }
    type Point = { getId(): number }
    const listener = map.data.addListener('click', ({ feature }: { feature: Point }) => {
      const site = sites.get(feature.getId())
      if (site) show(site)
    })
    const stop = watch(results, matches => {
      info.close()
      const visible = new Set(matches.map(site => site.id))
      map.data.setStyle((feature: Point) => {
        const site = sites.get(feature.getId())
        if (!site || !visible.has(site.id)) return { visible: false }
        return {
          visible: true, title: site.name_ja ?? site.name_en,
          icon: {
            path: maps.SymbolPath.CIRCLE, scale: 6, fillColor: CATEGORY_COLORS[site.category], fillOpacity: 0.95,
            strokeColor: site.danger ? DANGER_COLOR : '#ffffff', strokeWeight: site.danger ? 2.5 : 1,
          },
        }
      })
      if (matches.length === 1 && matches[0]) {
        map.setCenter({ lat: matches[0].lat, lng: matches[0].lng })
        map.setZoom(8)
        if (selected.value) show(matches[0])
      } else if (matches.length > 1 && matches.length < 100) {
        const bounds = new maps.LatLngBounds()
        for (const site of matches) bounds.extend({ lat: site.lat, lng: site.lng })
        map.fitBounds(bounds, 40)
      } else resetView?.()
    }, { immediate: true })
    dispose = () => { stop(); listener.remove(); info.close(); map.data.setMap(null) }
    if (state.value === 'loading') state.value = 'ready'
  } catch {
    state.value = 'map-error'
  }
})
</script>

<template>
  <div class="page-wrap map-page">
    <header class="page-intro">
      <h1>世界遺産マップ</h1>
      <p>世界遺産{{ total }}件を日本語名・英名・国名・登録年で検索できます。地図の印を押すと、保有国や登録年が分かります。</p>
      <p><GradeLink class="japan-link" to="/heritage-japan">日本の世界遺産{{ mapSummary.japan.length }}件を登録年順に見る →</GradeLink></p>
    </header>

    <section v-if="state === 'no-data'" class="content-panel" role="status">
      <h2>地図データの準備中</h2><p>世界遺産の一覧データを準備しています。公開までしばらくお待ちください。</p>
    </section>
    <template v-else>
      <div v-if="data" class="filters">
        <input v-model="query" type="search" aria-label="遺産名・国名・登録年" placeholder="遺産名・英名・国名・登録年">
        <select v-model="category" aria-label="遺産の区分">
          <option value="">すべての区分</option>
          <option v-for="item in counts" :key="item.category" :value="item.category">{{ item.label }}</option>
        </select>
        <label><input v-model="danger" type="checkbox"> 危機遺産</label>
        <label><input v-model="cross" type="checkbox"> 国境を越える遺産</label>
        <button type="button" @click="clearSearch">リセット</button>
        <strong role="status">{{ results.length }} / {{ data.sites.length }}件</strong>
      </div>
      <p v-if="selected" class="map-selected" role="status">
        <span>「{{ selected.name_ja || selected.name_en }}」を表示しています。</span>
        <button type="button" @click="clearSearch">すべての遺産を表示</button>
      </p>
      <ul v-if="data" class="map-legend" aria-label="凡例">
        <li v-for="item in counts" :key="item.category"><span class="legend-dot" :style="{ background: item.color }" />{{ item.label }} {{ item.count }}件</li>
        <li><span class="legend-dot legend-danger" />赤い縁は危機遺産 {{ dangerCount }}件</li>
      </ul>
      <section v-if="state === 'no-key'" class="content-panel" role="status">
        <h2>地図の表示準備中</h2><p>一覧の「Google Maps」で位置を確認できます。</p>
      </section>
      <section v-else-if="state === 'map-error'" class="content-panel" role="alert">
        <h2>地図を表示できませんでした</h2><p>時間をおいて、ページを読み込み直してください。</p>
      </section>
      <div v-else class="map-frame">
        <div ref="mapElement" class="map-canvas" aria-label="世界遺産の地図" />
        <p v-if="state === 'loading'" class="map-loading" role="status">地図を読み込んでいます…</p>
      </div>
      <section v-if="data" class="matches" aria-label="検索結果">
        <p v-if="!results.length">条件に合う遺産がありません。検索語や区分を変更してください。</p>
        <article v-for="site in results.slice(0, limit)" :key="site.id">
          <strong>{{ site.name_ja || site.name_en }}</strong>
          <small v-if="site.name_ja">{{ site.name_en }}</small>
          <span>{{ countries(site) }} ・ {{ site.year }}年登録</span>
          <span><i class="legend-dot" :style="{background: CATEGORY_COLORS[site.category]}" />
            {{ HERITAGE_CATEGORY_LABELS[site.category] }}{{ site.danger ? ' ・ 危機遺産' : '' }}{{ site.transboundary ? ' ・ 国境を越える遺産' : '' }}</span>
          <div>
            <button v-if="state === 'ready'" type="button" @click="focusSite?.(site)">地図で見る</button>
            <a :href="`https://www.google.com/maps/search/?api=1&query=${site.lat},${site.lng}`" target="_blank" rel="noopener noreferrer">Google Maps</a>
            <GradeLink v-if="detailIds.has(site.id)" :to="`/heritage/${site.id}`">登録理由と見どころ</GradeLink>
            <a :href="`https://whc.unesco.org/en/list/${site.id}`" target="_blank" rel="noopener noreferrer">UNESCO</a>
          </div>
        </article>
      </section>
      <button v-if="nextCount > 0" type="button" @click="limit += nextCount">さらに{{ nextCount }}件表示</button>
    </template>

    <section class="content-panel map-tips">
      <h2>世界遺産を地図で探すには</h2>
      <p>「日本 1993」のように国名と登録年の間に空白を入れると、姫路城や屋久島など、その年に登録された遺産をまとめて探せます。文化遺産と自然遺産の分布を比べるには、区分を切り替えてください。</p>
      <p>「危機遺産」を選ぶと、危機遺産リストに記載された遺産だけを表示します。複数の場所からなる遺産は、地図上の代表点と見たい場所が異なる場合があります。</p>
      <GuideNav />
    </section>
    <p v-if="data" class="map-source">
      出典：{{ data.source.publisher }}「<a :href="data.source.url" target="_blank" rel="noopener noreferrer">{{ data.source.title }}</a>」（<a :href="data.source.license_url" target="_blank" rel="noopener noreferrer">{{ data.source.license }}</a>、{{ data.source.retrieved_on }}取得）の名称・保有国・区分・登録年・位置を抜粋・加工して作成。加工後の一覧データも同じライセンスで提供します。本サービスはUNESCOの承認・推薦を受けたものではありません。位置は代表点で、資産の範囲を示すものではありません。
    </p>
  </div>
</template>

<style scoped>
.japan-link { color: var(--teal-dark); font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
.map-tips { margin-top: 24px; }
.filters, article div { display:flex; align-items:center; flex-wrap:wrap; gap:10px; }
.filters { margin-bottom:16px; }
.filters input[type=search] { flex:1 1 285px; min-width:0; }
.map-selected { display:flex; align-items:center; flex-wrap:wrap; gap:10px; margin:0 0 16px; font-weight:700; overflow-wrap:anywhere; }
.filters input[type=search], .filters select, .map-page > button, .filters button, .map-selected button, article button {
  font:inherit; color:inherit; padding:9px 12px; border:1px solid var(--line); border-radius:8px; background:var(--surface);
}
.filters label, .filters button, .map-selected button, article button, .map-page > button { cursor:pointer; }
.matches { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr)); gap:12px; margin:18px 0; }
article { display:flex; flex-direction:column; gap:6px; padding:16px; border:1px solid var(--line); border-radius:10px; background:var(--surface); overflow-wrap:anywhere; font-size:14px; }
article strong { font-size:16px; }
article div { margin-top:auto; padding-top:6px; }
article .legend-dot { display:inline-block; }
article a { color:#155c74; text-decoration:underline; }
.map-page { padding-bottom: 36px; }
.map-legend { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0 0 14px; padding: 0; list-style: none; color: var(--muted); font-size: 14px; }
.map-legend li { display: flex; align-items: center; gap: 6px; }
.legend-dot { width: 12px; height: 12px; border-radius: 50%; border: 1px solid #fff; box-shadow: 0 0 0 1px var(--line); }
.legend-danger { background: var(--surface); border: 2.5px solid #dc2626; box-shadow: none; }
.map-frame { position: relative; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: var(--surface); }
.map-canvas { width: 100%; height: min(70vh, 640px); min-height: 360px; }
.map-loading { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; color: var(--muted); pointer-events: none; }
.map-source { margin: 14px 0 0; color: var(--muted); font-size: 13px; line-height: 1.8; overflow-wrap: anywhere; }
:deep(.heritage-info) { display: grid; gap: 4px; max-width: 260px; color: #1f2937; font-size: 13px; line-height: 1.6; }
:deep(.heritage-info strong) { font-size: 15px; }
:deep(.heritage-info-sub) { color: #6b7280; }
:deep(.heritage-info-danger) { color: #dc2626; font-weight: 700; }
</style>
