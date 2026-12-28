<script setup lang="ts">
import { gradeConfig, type Grade } from '../../shared/grades'
import { themeVariables } from '../../shared/examConfig'

const props = defineProps<{ code: Grade }>()
const guide = studyGuides.find(item => item.code === props.code)!
const canStart = guide.free > 0 && !SITE.notice
const exam = '世界遺産検定' + guide.label
const title = exam + (canStart ? 'の無料模試・練習問題' : 'の模試') + 'と勉強法｜' + SITE.name
const description = exam + 'のオリジナル模試は1回' + guide.questions + '問。'
  + (canStart ? '登録不要で' + guide.free + '回分を無料で解けます。' : '') + guide.intro
const url = publicOrigin + guide.path
useHead({
  link: [{ rel: 'canonical', href: url }],
  style: [{ textContent: themeVariables(gradeConfig(props.code), '.study-guide') }],
})
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogUrl: url })
</script>

<template>
  <div class="study-guide">
    <header>
      <a :href="`/?grade=${code}`" :aria-label="SITE.name + ' ホーム'"><SiteLogo /></a>
      <a class="map-link" :href="`/map?grade=${code}`" aria-label="地図（世界遺産マップ）" title="世界遺産マップ">
        <UIcon name="i-lucide-map" aria-hidden="true" />地図
      </a>
      <GuideNav :current="code" />
    </header>
    <main>
      <section>
        <p class="eyebrow">{{ exam }} 対策</p>
        <h1>{{ canStart ? '無料模試' : '模試' }}と勉強法</h1>
        <p>オリジナル模試は1回{{ guide.questions }}問。1問ごとに正誤と解説を確認できます。<strong v-if="canStart">会員登録なしで{{ guide.free }}回分を無料で解けます。</strong></p>
        <div class="actions">
          <a v-if="canStart" class="primary-link" :href="`/practice/1/1?grade=${code}`">{{ guide.label }}の無料模試を始める</a>
          <a class="secondary-link" :href="`/?grade=${code}#practice-launcher`">模試・分野を選ぶ</a>
        </div>
      </section>
      <section>
        <h2>{{ guide.heading }}</h2>
        <p>{{ guide.intro }}</p>
        <ol><li v-for="step in guide.steps" :key="step">{{ step }}</li></ol>
        <div class="actions">
          <a :href="`/heritage-japan?grade=${code}`">日本の世界遺産を登録年順に見る</a>
          <a :href="`/exam-overview?grade=${code}`">試験概要を確認する</a>
        </div>
      </section>
      <section v-if="canStart">
        <h2>無料で解ける{{ guide.label }}の模試</h2>
        <p>解答履歴を残して、間違えた問題を復習したい場合は、演習前に<a :href="`/login?grade=${code}`">ログイン</a>してください。</p>
        <div class="actions">
          <a v-for="n in guide.free" :key="n" class="secondary-link" :href="`/practice/${n}/1?grade=${code}`">模擬試験{{ n }}</a>
        </div>
      </section>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.study-guide { --teal: var(--brand-primary); --teal-dark: var(--brand-primary-dark); --aqua: var(--brand-header); }
header, main { width: min(820px, 92%); margin: auto; }
header, .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
header { justify-content: space-between; padding: 18px 0; }
header > a { white-space: nowrap; }
.map-link { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border: 1px solid var(--teal-dark); border-radius: 8px; background: white; color: var(--teal-dark); font-weight: 800; }
.map-link:hover { background: var(--teal-dark); color: white; }
main { padding-bottom: 32px; }
section { background: white; padding: clamp(20px, 5vw, 42px); border-radius: 12px; margin-bottom: 16px; }
section:first-child { border-top: 5px solid var(--teal); }
.eyebrow, li::marker { color: var(--teal-dark); font-weight: 700; }
h1, h2 { font-weight: 800; line-height: 1.4; text-wrap: balance; }
h1 { font-size: clamp(26px, 5vw, 38px); margin: 6px 0 14px; }
h2 { font-size: 22px; margin-bottom: 12px; }
p, li { line-height: 1.9; }
ol { list-style: decimal; padding-left: 1.5em; }
li { padding-left: 6px; margin-top: 14px; }
.actions { margin-top: 22px; }
main a:not([class]) { color: var(--teal-dark); text-decoration: underline; text-underline-offset: 4px; }
@media (max-width: 520px) { .actions a { width: 100%; } }
</style>
