<script setup lang="ts">
import { MAX_RETRY_POSITIONS, weakestCategory, type PracticeSummary } from '~/utils/practiceTally'

const props = defineProps<{
  summary: PracticeSummary
  /** Set when one whole mock exam was solved; null for a custom selection. */
  examNumber: number | null
}>()

const { label: gradeLabel, FREE_EXAM_MAX, AVAILABLE_EXAM_MAX, QUESTIONS_PER_EXAM } = useGrade()
const { user, isLoggedIn, authResolved } = useAuth()

const percent = (correct: number, answered: number) => Math.round(correct / answered * 100)
const categoryLabel = (code: string) => MAJOR_CATEGORIES.find(item => item.value === code)?.label ?? code
const weakest = computed(() => weakestCategory(props.summary))

const hasFullAccess = computed(() => !PAYMENTS_ENABLED || user.value?.paid_content_access === true)
const nextExam = computed(() => (
  props.examNumber !== null && props.examNumber < AVAILABLE_EXAM_MAX ? props.examNumber + 1 : null
))
const nextExamLocked = computed(() => (
  nextExam.value !== null && nextExam.value > FREE_EXAM_MAX && !hasFullAccess.value
))
const paidExamCount = Math.max(0, AVAILABLE_EXAM_MAX - FREE_EXAM_MAX)

const retryTarget = computed(() => {
  const positions = props.summary.incorrect
  const first = positions[0]
  if (!first || positions.length > MAX_RETRY_POSITIONS) return null
  return {
    path: `/practice/${first.examNumber}/${first.questionNumber}`,
    query: {
      exams: [...new Set(positions.map(position => position.examNumber))].join(','),
      review: positions.map(position => `${position.examNumber}.${position.questionNumber}`).join(','),
    },
  }
})
const signupTarget = computed(() => ({
  path: '/signup',
  query: { redirect: nextExam.value === null ? '/' : nextExamLocked.value ? '/premium' : `/practice/${nextExam.value}/1` },
}))

const heading = useTemplateRef('heading')
onMounted(() => heading.value?.focus())
</script>

<template>
  <section class="practice-completion" aria-labelledby="completion-title">
    <h2 id="completion-title" ref="heading" tabindex="-1">
      {{ examNumber === null ? '選択した問題を解き終えました' : `模擬試験${examNumber}を解き終えました` }}
    </h2>

    <template v-if="summary.answered">
      <p class="score">
        <span><strong>{{ summary.correct }}</strong> / {{ summary.answered }}問正解</span>
        <span>正答率 <strong>{{ percent(summary.correct, summary.answered) }}%</strong></span>
      </p>
      <p v-if="summary.answered < summary.total" class="note">全{{ summary.total }}問のうち、今回このタブで解答した{{ summary.answered }}問の結果です。</p>

      <PracticeShare :summary="summary" finished />
      <template v-if="summary.categories.length > 1">
        <h3>分野別の結果</h3>
        <ul class="categories">
          <li v-for="category in summary.categories" :key="category.code">
            <span>{{ categoryLabel(category.code) }}</span>
            <progress :value="category.correct" :max="category.answered" :aria-label="`${categoryLabel(category.code)}の正答率`" />
            <span class="category-score">{{ category.correct }} / {{ category.answered }}問</span>
          </li>
        </ul>
        <p v-if="weakest">正答率が最も低かったのは「{{ categoryLabel(weakest.code) }}」です。</p>
      </template>
    </template>

    <div class="actions">
      <GradeLink v-if="nextExam !== null && !nextExamLocked" class="primary-link" :to="`/practice/${nextExam}/1`">模擬試験{{ nextExam }}へ進む</GradeLink>
      <GradeLink v-if="retryTarget" class="secondary-link" :to="retryTarget">間違えた{{ summary.incorrect.length }}問を解き直す</GradeLink>
      <GradeLink class="secondary-link" to="/">トップへ戻る</GradeLink>
    </div>

    <aside v-if="nextExamLocked" class="offer" aria-labelledby="offer-title">
      <h3 id="offer-title">{{ gradeLabel }}の模試は、あと{{ paidExamCount }}回分あります</h3>
      <p>プレミアム会員になると、模擬試験{{ FREE_EXAM_MAX + 1 }}以降の{{ (paidExamCount * QUESTIONS_PER_EXAM).toLocaleString('ja-JP') }}問も解けます。1級・準1級・2級共通で{{ PRICE_LABEL }}（税込）／月、毎月自動更新です。契約管理から解約できます。</p>
      <GradeLink class="primary-link" to="/premium">プレミアム会員の内容を見る</GradeLink>
    </aside>

    <p v-if="authResolved && !isLoggedIn" class="signup-note">
      ログインしていないため、今回の解答は履歴に残りません。<GradeLink :to="signupTarget">無料で会員登録</GradeLink>すると、次回から解答履歴を保存し、間違えた問題をまとめて復習できます。
    </p>
  </section>
</template>

<style scoped>
.practice-completion { margin-top: 24px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: #fff; overflow-wrap: anywhere; }
h2 { margin: 0; font-size: 1.35rem; line-height: 1.5; scroll-margin-top: 150px; }
h2:focus { outline: none; }
h3 { margin: 0 0 10px; font-size: 1rem; line-height: 1.6; }
p { margin: 12px 0 0; line-height: 1.8; }
.score { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 28px; margin-bottom: 20px; }
.score strong { font-size: 2rem; color: var(--teal-dark); }
.note { margin: -10px 0 20px; color: var(--muted); font-size: .9rem; }
.categories { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.categories li { display: grid; grid-template-columns: 9em minmax(0, 1fr) 6em; align-items: center; gap: 12px; }
.category-score { text-align: right; font-variant-numeric: tabular-nums; }
progress { width: 100%; height: 10px; border: 0; border-radius: 5px; overflow: hidden; background: var(--line); accent-color: var(--teal); }
progress::-webkit-progress-bar { background: var(--line); }
progress::-webkit-progress-value { background: var(--teal); }
progress::-moz-progress-bar { background: var(--teal); }
.actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
.offer { margin-top: 24px; padding: 20px; border-radius: 8px; background: var(--theme-soft); }
.offer p { margin: 0 0 16px; }
.signup-note { margin-top: 20px; color: var(--muted); font-size: .95rem; }
.signup-note a { color: var(--teal-dark); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 600px) {
  .practice-completion { padding: 18px 16px; }
  .categories li { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; }
  .categories progress { grid-row: 2; grid-column: 1 / -1; }
  .actions a, .offer a { width: 100%; text-align: center; }
}
</style>
