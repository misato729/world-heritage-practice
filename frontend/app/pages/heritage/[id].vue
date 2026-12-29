<script setup lang="ts">
import { criteriaLabels, japanDetails } from '../../../shared/japanDetails'
import { HERITAGE_CATEGORY_LABELS } from '../../../shared/schemas/heritage-site'

definePageMeta({ key: route => route.path })
const { japan, source } = mapSummary
const id = useRoute().params.id
const site = japan.find(candidate => String(candidate.id) === id)
if (!site || !japanDetails[site.id]) throw createError({ statusCode: 404, statusMessage: 'Heritage site not found' })
const detail = japanDetails[site.id]!
const related = japan.find(candidate => candidate.id === detail.related)!
const category = HERITAGE_CATEGORY_LABELS[site.category]
const natural = site.category === 'natural'
const reference = natural ? 'https://www.env.go.jp/nature/isan/worldheritage/'
  : site.id === 1449 ? 'https://kunishitei.bunka.go.jp/heritage/detail/901/17'
  : site.id === 1757 ? 'https://www.bunka.go.jp/koho_hodo_oshirase/hodohappyo/94413401.html'
  : 'https://www.bunka.go.jp/seisaku/bunkazai/shokai/sekai_isan/ichiran/index.html'
useHeritageSeo(`/heritage/${site.id}`, site.name, `${site.name}の登録理由・登録基準と見どころ｜${SITE.name}`,
  `${site.name}（${site.year}年登録・${category}）。${detail.value}`)
</script>

<template>
  <article class="page-wrap property">
    <GradeLink to="/heritage-japan">← 日本の世界遺産一覧</GradeLink>
    <header class="page-intro">
      <p class="facts">{{ site.year }}年登録　{{ category }}　{{ detail.location }}</p>
      <h1>{{ site.name }}</h1>
      <p lang="en">{{ site.name_en }}</p>
    </header>
    <section class="content-panel">
      <h2>なぜ世界遺産に登録された？</h2>
      <p>{{ detail.value }}</p>
      <h3>登録基準</h3>
      <dl>
        <div v-for="key in detail.criteria" :key="key">
          <dt>({{ key }})</dt><dd>{{ criteriaLabels[key] }}</dd>
        </div>
      </dl>
      <h2>見どころ</h2>
      <p>{{ detail.highlight }}</p>
      <p v-if="site.transboundary">複数国にまたがる遺産です。地図の代表点は日本国外にあります。</p>
      <GradeLink :to="`/map?site=${site.id}`">世界遺産マップで位置を確認する →</GradeLink>
    </section>
    <section class="content-panel study">
      <h2>世界遺産検定の学習ポイント</h2>
      <p>{{ detail.study }}</p>
      <GradeLink :to="`/heritage/${related.id}`">比べて覚える　{{ related.name }}（{{ related.year }}年）→</GradeLink>
    </section>
    <footer>
      <a :href="`https://whc.unesco.org/en/list/${site.id}/`">UNESCOの解説・写真（英語）</a>　
      <a :href="reference">{{ natural ? '環境省' : '文化庁' }}の資料</a>
      <p>名称・登録年・区分は {{ source.publisher }}「<a :href="source.url">{{ source.title }}</a>」（{{ source.retrieved_on }}取得）から抜粋し、日本語表記を追加。加工したデータは<a :href="source.license_url">{{ source.license }}</a>で提供します。</p>
    </footer>
    <GuideNav />
  </article>
</template>

<style scoped>
.property { max-width: 820px; overflow-wrap: anywhere; line-height: 1.85; padding-block: 24px 48px; }
.property a { color: var(--teal-dark); text-decoration: underline; text-underline-offset: 4px; }
.facts { color: var(--teal-dark); font-weight: 700; margin-top: 18px; }
h1 { line-height: 1.45; text-wrap: pretty; }
section { margin-block: 20px; }
section p { margin: 10px 0 16px; }
h2 { font-size: clamp(18px, 3vw, 22px); line-height: 1.5; }
h3 { font-size: 16px; }
dl { margin: 6px 0 24px; }
dl div { display: flex; align-items: baseline; gap: 12px; border-bottom: 1px solid var(--line); padding: 8px 0; }
dt { flex: 0 0 3em; background: var(--aqua); text-align: center; font-weight: 700; border-radius: 6px; }
dd { margin: 0; }
.study { border-left: 4px solid var(--teal-dark); }
footer { font-size: 14px; margin-bottom: 24px; }
footer p { margin-top: 8px; font-size: 13px; }
</style>
