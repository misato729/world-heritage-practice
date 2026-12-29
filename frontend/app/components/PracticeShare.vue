<script setup lang="ts">
import type { PracticeSummary } from '~/utils/practiceTally'
import { practicePost } from '~/utils/practiceShare'
import { practiceCard } from '~/utils/practiceCard'

const props = defineProps<{ summary: PracticeSummary, finished?: boolean }>()
const { grade, label } = useGrade()
const destination = publicOrigin + studyGuides.find(item => item.code === grade)!.path
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const includeScore = ref(false)
const date = ref('')
const image = ref('')
const failed = ref(false)
const post = computed(() => practicePost(props.summary, label, includeScore.value, destination))

function openShare() {
  includeScore.value = false
  date.value = new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' })
  dialog.value?.showModal()
}

watchEffect((cleanup) => {
  image.value = ''
  failed.value = false
  if (!date.value) return
  let active = true
  cleanup(() => { active = false })
  practiceCard(post.value, date.value, publicOrigin).then(
    png => { if (active) image.value = png },
    () => { if (active) failed.value = true },
  )
})
</script>

<template>
  <div class="share-row" :class="{ finished }">
    <template v-if="!finished">
      <div class="counts">
        <strong>{{ summary.answered }} / {{ summary.total }}問解答</strong>
        <span>{{ summary.correct }}問正解・正答率{{ Math.round(summary.correct / summary.answered * 100) }}%</span>
        <progress :value="summary.answered" :max="summary.total" aria-label="解答の進み具合" />
      </div>
    </template>
    <button class="secondary-link" type="button" @click="openShare">
      {{ finished ? '結果をシェア' : 'ここまでの結果をシェア' }}
    </button>
    <dialog ref="dialog" aria-labelledby="share-title" @close="date = ''">
      <header>
        <h2 id="share-title">学習記録をシェア</h2>
        <button type="button" autofocus @click="dialog?.close()">閉じる</button>
      </header>
      <p>このタブで解答した分を集計しています。同じ問題は最後の解答で数えます。</p>
      <label><input v-model="includeScore" type="checkbox">正解数と正答率を載せる</label>
      <img v-if="image" :src="image" alt="シェア画像のプレビュー" width="1200" height="675">
      <p v-else role="status">{{ failed ? '画像を作成できませんでした。投稿文のみ共有できます。' : '画像を作成中…' }}</p>
      <p class="post">{{ post.text }}</p>
      <p>画像も投稿する場合は、先に保存してXの投稿画面で添付してください。</p>
      <div class="actions">
        <a v-if="image" :href="image" download="heritage-practice.png" class="secondary-link">画像を保存</a>
        <a :href="post.href" target="_blank" rel="noopener noreferrer" class="primary-link">Xで投稿画面を開く</a>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.share-row, header, .actions { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; justify-content: space-between; }
.share-row { margin-bottom: 16px; }
.share-row:not(.finished) { padding: 12px 16px; background: var(--aqua); border-radius: 10px; }
.counts { display: flex; flex: 1 1 240px; flex-wrap: wrap; gap: 5px 14px; align-items: baseline; font-size: 14px; }
.counts strong { color: var(--teal-dark); font-size: 16px; }
progress { width: 100%; height: 8px; accent-color: var(--teal-dark); }
dialog { margin: auto; padding: clamp(16px, 4vw, 26px); border: 0; border-radius: 16px; background: white; color: var(--ink); width: min(540px, 94vw); max-height: 92dvh; overflow: auto; overscroll-behavior: contain; }
dialog::backdrop { background: rgb(15 35 32 / 54%); }
header { position: sticky; top: 0; background: white; }
header h2 { font-size: 19px; margin: 0; }
header button { color: var(--teal-dark); min-height: 44px; font-weight: bold; cursor: pointer; }
dialog p { font-size: 14px; line-height: 1.6; margin: 10px 0; color: var(--muted); }
label { display: flex; gap: 8px; align-items: center; min-height: 44px; font-weight: 700; cursor: pointer; }
input { width: 18px; height: 18px; accent-color: var(--teal-dark); }
img { display: block; width: 100%; height: auto; border-radius: 8px; }
.post { white-space: pre-line; overflow-wrap: anywhere; color: var(--ink); background: #f5f7f6; padding: 12px; border-radius: 8px; }
.actions > a { flex: 1 0 auto; }
@media (max-width: 600px) {
  .share-row > button, .actions > a { width: 100%; }
}
</style>
