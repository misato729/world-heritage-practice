<script setup lang="ts">
import { HERITAGE_CATEGORY_LABELS } from '../../shared/schemas/heritage-site'
const { japan, source } = mapSummary
const cultural = japan.filter(site => site.category === 'cultural').length
const natural = japan.filter(site => site.category === 'natural').length
const title = `日本の世界遺産一覧｜全${japan.length}件の登録年・区分・地図｜${SITE.name}`
const description = `日本の世界遺産${japan.length}件（文化遺産${cultural}件・自然遺産${natural}件）を登録年順に掲載。遺産名を選ぶと、登録理由や見どころ、世界遺産検定の学習ポイントを読めます。`
useHeritageSeo('/heritage-japan', '日本の世界遺産一覧', title, description)
</script>

<template>
  <div class="page-wrap japan">
    <header class="page-intro">
      <h1>日本の世界遺産一覧</h1>
      <p>{{ description }}</p>
      <p><GradeLink to="/map">世界遺産マップで国名・登録年から探す →</GradeLink></p>
    </header>
    <table>
      <caption>日本の世界遺産を登録年順に見る</caption>
      <thead><tr><th scope="col">登録年</th><th scope="col">遺産名・地図</th><th scope="col">区分</th></tr></thead>
      <tbody>
        <tr v-for="site in japan" :key="site.id">
          <td>{{ site.year }}年</td>
          <th scope="row">
            <GradeLink :to="`/heritage/${site.id}`">{{ site.name }}</GradeLink>
            <GradeLink class="map-link" :to="`/map?site=${site.id}`" :aria-label="`${site.name}を地図で見る`">地図で見る</GradeLink>
            <small v-if="site.transboundary">複数国にまたがる遺産。地図の代表点は日本国外です。</small>
          </th>
          <td>{{ HERITAGE_CATEGORY_LABELS[site.category] }}</td>
        </tr>
      </tbody>
    </table>
    <p class="credit">出典：{{ source.publisher }}「<a :href="source.url">{{ source.title }}</a>」（{{ source.retrieved_on }}取得）を日本語表記にし、登録年順に編集。この一覧は<a :href="source.license_url">{{ source.license }}</a>で提供します。</p>
    <section class="content-panel">
      <h2>世界遺産検定の勉強に使うには</h2>
      <p>1993年に登録された4件から、文化遺産と自然遺産をそれぞれ2件ずつ挙げてみましょう。次に地図で白神山地と屋久島の位置を比べてみてください。</p>
      <GuideNav />
    </section>
  </div>
</template>

<style scoped>
.japan { padding-bottom: 32px; }
.japan a { color: var(--teal-dark); text-decoration: underline; text-underline-offset: 3px; }
table { width: 100%; background: var(--surface); border-collapse: collapse; }
caption { text-align: left; font-weight: 800; margin-bottom: 12px; }
th, td { text-align: left; padding: 14px; border-bottom: 1px solid var(--line); }
td { white-space: nowrap; width: 1%; }
thead { background: var(--aqua); }
tbody th { overflow-wrap: anywhere; }
.map-link { display: block; width: fit-content; padding-top: 6px; font-size: 13px; font-weight: 500; }
small { display: block; margin-top: 4px; font-weight: 400; }
.credit { font-size: 13px; line-height: 1.8; margin: 14px 0 26px; }
@media (max-width: 600px) { th, td { padding: 12px 5px; font-size: 14px; } }
</style>
