<script setup lang="ts">
import type { Block } from '../../shared/schemas/content'
import type { HeritageNames } from '../../shared/schemas/heritage-names'
import { heritageLinks } from '../utils/heritageLinks'

type Choice = { id: number, content_blocks: Block[] }
const props = defineProps<{
  question: { content_blocks: Block[], choices: Choice[] }
  correctChoice: Choice
  explanation: Block[]
}>()

const names = shallowRef<HeritageNames | null>(null)
const links = computed(() => names.value ? heritageLinks(props, names.value) : [])
// Without the name list the link to the whole map still works.
onMounted(async () => { names.value = await loadHeritageNames().catch(() => null) })
</script>

<template>
  <section class="heritage-map-links" aria-labelledby="heritage-map-links-title">
    <h2 id="heritage-map-links-title">地図で確認</h2>
    <p>{{ links.length ? '問題と解説に出てくる世界遺産の位置を確認できます。' : '世界遺産の位置を地図で確認できます。' }}</p>
    <!-- A new tab keeps the answer and the position in the exam. -->
    <ul>
      <li v-for="link in links" :key="link.id">
        <GradeLink :to="`/map?site=${link.id}`" target="_blank" rel="noopener">
          <UIcon name="i-lucide-map-pin" aria-hidden="true" /><span>{{ link.name }}<span class="sr-only">を地図で見る（新しいタブ）</span></span>
        </GradeLink>
      </li>
      <li v-if="!links.length">
        <GradeLink to="/map" target="_blank" rel="noopener">
          <UIcon name="i-lucide-map" aria-hidden="true" /><span>世界遺産マップを開く<span class="sr-only">（新しいタブ）</span></span>
        </GradeLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.heritage-map-links { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--line); }
h2 { margin: 0 0 6px; color: #30464d; font-size: 16px; }
p { margin: 0 0 12px; color: #506168; font-size: 14px; }
ul { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
li { max-width: 100%; }
a { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 8px 14px; border: 1px solid var(--teal-dark); border-radius: 8px; background: var(--surface); color: var(--teal-dark); font-weight: 700; line-height: 1.5; text-decoration: none; overflow-wrap: anywhere; }
a:hover { background: var(--teal-dark); color: #fff; }
a :deep(svg), a :deep(.iconify) { flex-shrink: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
