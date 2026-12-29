<script setup lang="ts">
const { label: gradeLabel, config, EXAM_CATALOG, FREE_EXAM_MAX, QUESTIONS_PER_EXAM, AVAILABLE_EXAM_MAX } = useGrade()
// Slots after the grade's selectable number are still being written: shown, not selectable.
const examInDevelopment = (examNumber: number) => AVAILABLE_EXAM_MAX !== undefined && examNumber > AVAILABLE_EXAM_MAX
import { MAX_REVIEW_POSITIONS } from '~/utils/reviewPositions'
import { createPracticeSelectionSchema } from '../../shared/schemas/practice.ts'
import { apiFormErrors, focusFormError } from '~/utils/apiFormErrors'
import {
  createPracticeSeed,
  shufflePracticeSequence,
  type PracticeOrder,
} from '~/utils/practiceSequence'

type LauncherMode = 'exam' | 'conditions' | 'incorrect'

import type { PublishedUpdate } from '../../shared/schemas/service-update'
const { $api: api } = useNuxtApp()
const { data: updates, status: updatesStatus, refresh: reloadUpdates } = useAsyncData(
  'service-updates', () => api<{ data: PublishedUpdate[] }>('/api/v1/updates'), { server: false },
)

const initialUpdateCount = 5
const showAllUpdates = ref(false)
const visibleUpdates = computed(() => {
  const items = updates.value?.data ?? []
  return showAllUpdates.value ? items : items.slice(0, initialUpdateCount)
})

const freeCount = Math.min(FREE_EXAM_MAX, AVAILABLE_EXAM_MAX)
const canStart = freeCount > 0 && !SITE.notice
const title = `${SITE.exam_name}の模擬試験・分野別問題｜${SITE.name}`
const description = `${SITE.description}模試や分野を選び、1問ごとに解説を確認できます。` + (canStart ? '無料模試は登録不要です。' : '')
useHead({
  link: [{ rel: 'canonical', href: publicOrigin + '/' }],
  meta: [{ name: 'google-site-verification', content: 'PuZKCQ0h8Gw0O5giyW4vhHzefIXfNLjjmgfncUzgjh4' }],
})

useSeoMeta({
  title,
  description,
  ogUrl: publicOrigin + '/',
  ogTitle: title,
  ogDescription: description,
})

const categoryOrder = ['fundamentals', 'japan', 'world_culture', 'world_nature', 'other']
const majorCategories = [...config.categories.major]
  .sort((left, right) => categoryOrder.indexOf(left.value) - categoryOrder.indexOf(right.value))
const categoryValues = majorCategories.map(category => category.value)
const selectionSchema = createPracticeSelectionSchema(config)
const conditionForm = useTemplateRef('conditionForm')

const { user, sessionVersion } = useAuth()
const startingPractice = ref(false)
const startError = ref('')
let active = true
onScopeDispose(() => { active = false })
const launcherMode = ref<LauncherMode>('exam')

const hasFullAccess = computed(() => (
  hasFullExamAccess(user.value)
))
const freeExams = computed(() => EXAM_CATALOG.filter(exam => exam.exam_number <= FREE_EXAM_MAX))
const availableExams = computed(() => (
  (hasFullAccess.value ? EXAM_CATALOG : freeExams.value).filter(exam => !examInDevelopment(exam.exam_number))
))
const availableExamNumbers = computed(() => availableExams.value.map(exam => exam.exam_number))
const conditions = reactive({ exam_numbers: [...availableExamNumbers.value], major_categories: [...categoryValues] })
const { exam_numbers: selectedExamNumbers, major_categories: selectedMajorCategories } = toRefs(conditions)

const allExamsSelected = computed({
  get: () => (
    availableExamNumbers.value.length > 0
    && selectedExamNumbers.value.length === availableExamNumbers.value.length
    && availableExamNumbers.value.every(examNumber => selectedExamNumbers.value.includes(examNumber))
  ),
  set: (selected: boolean) => {
    selectedExamNumbers.value = selected ? [...availableExamNumbers.value] : []
  },
})
const someExamsSelected = computed(() => (
  selectedExamNumbers.value.length > 0 && !allExamsSelected.value
))
const allCategoriesSelected = computed({
  get: () => (
    selectedMajorCategories.value.length === categoryValues.length
    && categoryValues.every(value => selectedMajorCategories.value.includes(value))
  ),
  set: (selected: boolean) => {
    selectedMajorCategories.value = selected ? [...categoryValues] : []
  },
})
const someCategoriesSelected = computed(() => (
  selectedMajorCategories.value.length > 0 && !allCategoriesSelected.value
))
const sortedSelectedExamNumbers = computed(() => (
  [...selectedExamNumbers.value].sort((left, right) => left - right)
))
const sortedSelectedCategories = computed(() => categoryValues.filter(value => selectedMajorCategories.value.includes(value)))
const selectionKey = computed(() => JSON.stringify([sortedSelectedExamNumbers.value, sortedSelectedCategories.value]))
const hasConditionSelection = computed(() => selectionSchema.safeParse(conditions).success)
watch(selectionKey, () => { startError.value = ''; conditionForm.value?.setErrors([]) })

// Count only on the conditions panel; navigation remains independent of this request.
const countCatalog = ref<{ exam_number: number, question_numbers: number[], access?: string }[] | null>(null)
const countLoading = ref(false)
const countError = ref(false)
const selectedQuestionCount = computed(() => !hasConditionSelection.value ? 0 : countCatalog.value === null ? null
  : countCatalog.value.filter(exam => selectedExamNumbers.value.includes(exam.exam_number) && exam.access !== 'paid_membership_required')
    .reduce((sum, exam) => sum + exam.question_numbers.length, 0))
let countGeneration = 0
watch([launcherMode, sortedSelectedCategories, sessionVersion, user], (_value, _old, onCleanup) => {
  const generation = ++countGeneration
  const controller = new AbortController()
  countCatalog.value = null
  countError.value = false
  countLoading.value = launcherMode.value === 'conditions' && sortedSelectedCategories.value.length > 0
  const timer = setTimeout(async () => {
    if (!countLoading.value) return
    try {
      const response = await api<{ data: { exam_number: number, question_numbers: number[], access?: string }[] }>('/api/v1/exams', {
        query: { major_categories: sortedSelectedCategories.value.join(','), count: '1' }, signal: controller.signal,
      })
      if (active && generation === countGeneration) countCatalog.value = response.data
    } catch {
      if (active && generation === countGeneration) countError.value = true
    } finally {
      if (active && generation === countGeneration) countLoading.value = false
    }
  }, 200)
  onCleanup(() => { clearTimeout(timer); controller.abort() })
}, { immediate: true })

const examIsLocked = (examNumber: number) => examNumber > FREE_EXAM_MAX && !hasFullAccess.value
const examTarget = (examNumber: number) => (
  examIsLocked(examNumber) ? '/premium' : `/practice/${examNumber}/1`
)
// Recheck publication metadata on start; displayed counts never authorize access.
const startConditionalPractice = async (order: PracticeOrder) => {
  if (!hasConditionSelection.value || startingPractice.value) return
  startingPractice.value = true
  startError.value = ''
  const owner = user.value
  const version = sessionVersion.value
  const selection = selectionKey.value
  const isCurrentStart = () => active && owner === user.value && version === sessionVersion.value
    && launcherMode.value === 'conditions'
    && selection === selectionKey.value
  try {
    const response = await api<{ data: { exam_number: number, question_numbers: number[], access?: string }[] }>('/api/v1/exams', {
      query: { major_categories: sortedSelectedCategories.value.join(',') },
    })
    if (!isCurrentStart()) return
    let sequence = response.data.filter(exam => exam.access !== 'paid_membership_required' && selectedExamNumbers.value.includes(exam.exam_number))
      .flatMap(exam => exam.question_numbers.map(questionNumber => ({ examNumber: exam.exam_number, questionNumber })))
      .sort((left, right) => left.examNumber - right.examNumber || left.questionNumber - right.questionNumber)
    if (!sequence.length) { startError.value = '選択した条件に公開中の問題はありません。'; return }
    if (sequence.length > MAX_REVIEW_POSITIONS) { startError.value = `対象が${MAX_REVIEW_POSITIONS}問を超えています。条件を絞ってください。`; return }
    const query: Record<string, string> = {
      exams: sortedSelectedExamNumbers.value.join(','),
      review: sequence.map(position => `${position.examNumber}.${position.questionNumber}`).join(','),
    }
    if (order === 'random') {
      const seed = createPracticeSeed()
      sequence = shufflePracticeSequence(sequence, seed)
      query.order = order
      query.seed = String(seed)
    }
    const firstPosition = sequence[0]!
    await navigateTo({ path: `/practice/${firstPosition.examNumber}/${firstPosition.questionNumber}`, query })
  } catch (error) {
    if (isCurrentStart()) {
      conditionForm.value?.setErrors(apiFormErrors(error, { major_categories: '出題範囲' }))
      startError.value = '公開中の問題を確認できませんでした。もう一度お試しください。'
    }
  } finally { startingPractice.value = false }
}

watch(availableExamNumbers, (examNumbers, previousExamNumbers) => {
  const previouslySelectedAll = (
    previousExamNumbers.length > 0
    && previousExamNumbers.every(examNumber => selectedExamNumbers.value.includes(examNumber))
  )
  selectedExamNumbers.value = previouslySelectedAll
    ? [...examNumbers]
    : selectedExamNumbers.value.filter(examNumber => examNumbers.includes(examNumber))
})

</script>

<template>
  <div class="home-main">
    <section class="overview-section">
      <div class="overview-copy">
        <p class="heritage-eyebrow">世界遺産検定 {{ gradeLabel }}</p>
        <h1>模試と分野別問題で学ぶ</h1>
        <p class="overview-detail">
          <strong v-if="canStart">模試{{ freeCount }}回分を登録なしで無料演習。</strong>
          1回{{ QUESTIONS_PER_EXAM }}問。1問ごとに解説を読めます。
        </p>
        <div class="overview-actions">
          <GradeLink v-if="canStart" class="primary-link" :to="examTarget(1)">
            {{ gradeLabel }}の無料模試を始める<UIcon name="i-lucide-arrow-right" aria-hidden="true" />
          </GradeLink>
          <GradeLink class="secondary-link" to="/exam-overview">試験概要を見る</GradeLink>
        </div>
        <GuideNav />
        <p class="heritage-nav"><GradeLink to="/map">世界遺産マップ</GradeLink><GradeLink to="/heritage-japan">日本の世界遺産一覧</GradeLink></p>
      </div>
    </section>

    <section v-if="SITE.notice" class="preparation-notice" aria-labelledby="preparation-title">
      <UIcon name="i-lucide-book-open" aria-hidden="true" />
      <div><h2 id="preparation-title">問題の公開準備中</h2><p>{{ SITE.notice }}</p></div>
    </section>

    <DailyQuestion />

    <section id="practice-launcher" class="practice-launcher" aria-labelledby="practice-launcher-title">
      <div class="launcher-heading">
        <div>
          <h2 id="practice-launcher-title" class="section-heading">
            <span>問題演習を始める</span>
          </h2>
        </div>
        <p>模試を1回分解くか、取り組みたい分野と模試を自由に組み合わせて始められます。</p>
      </div>

      <div class="launcher-tabs" role="tablist" aria-label="問題演習の開始方法">
        <button
          id="exam-mode-tab"
          type="button"
          role="tab"
          :aria-selected="launcherMode === 'exam'"
          aria-controls="exam-mode-panel"
          :class="{ active: launcherMode === 'exam' }"
          @click="launcherMode = 'exam'"
        >
          <UIcon name="i-lucide-files" />
          模試を選ぶ
        </button>
        <button
          id="conditions-mode-tab"
          type="button"
          role="tab"
          :aria-selected="launcherMode === 'conditions'"
          aria-controls="conditions-mode-panel"
          :class="{ active: launcherMode === 'conditions' }"
          @click="launcherMode = 'conditions'"
        >
          <UIcon name="i-lucide-list-filter" />
          条件を指定
        </button>
        <button id="incorrect-mode-tab" type="button" role="tab" :aria-selected="launcherMode === 'incorrect'" aria-controls="incorrect-mode-panel" :class="{ active: launcherMode === 'incorrect' }" @click="launcherMode = 'incorrect'"><UIcon name="i-lucide-list-restart" />間違えた問題</button>
      </div>

      <div
        v-if="launcherMode === 'exam'"
        id="exam-mode-panel"
        class="launcher-panel"
        role="tabpanel"
        aria-labelledby="exam-mode-tab"
      >
        <div class="exam-grid-heading">
          <p><strong>全{{ EXAM_CATALOG.length }}回の構成</strong><span>各{{ QUESTIONS_PER_EXAM }}問</span></p>
          <GradeLink v-if="!hasFullAccess" class="premium-info-link" to="/premium">
            <UIcon name="i-lucide-lock-keyhole" />
            模擬試験{{ FREE_EXAM_MAX + 1 }}以降はプレミアム会員向けです
          </GradeLink>
        </div>
        <div class="exam-grid">
          <template v-for="exam in EXAM_CATALOG" :key="exam.exam_number">
            <span
              v-if="examInDevelopment(exam.exam_number)"
              class="exam-card exam-card-development"
              aria-disabled="true"
              :aria-label="`模擬試験${exam.exam_number}（開発中）`"
            >
              <strong>{{ exam.exam_number }}</strong>
              <small>開発中</small>
            </span>
            <GradeLink
              v-else
              class="exam-card"
              :to="examTarget(exam.exam_number)"
              :aria-label="examIsLocked(exam.exam_number) ? `模擬試験${exam.exam_number}はプレミアム会員向けです` : `模擬試験${exam.exam_number}を始める`"
            >
              <strong>{{ exam.exam_number }}</strong>
              <UIcon v-if="examIsLocked(exam.exam_number)" name="i-lucide-lock-keyhole" aria-hidden="true" />
            </GradeLink>
          </template>
        </div>
      </div>

      <div
        v-else-if="launcherMode === 'conditions'"
        id="conditions-mode-panel"
        class="launcher-panel"
        role="tabpanel"
        aria-labelledby="conditions-mode-tab"
      >
        <UForm ref="conditionForm" :schema="selectionSchema" :state="conditions" class="condition-form" novalidate @error="focusFormError" @submit="startConditionalPractice('sequential')">
          <div class="condition-fields">
            <fieldset class="condition-fieldset">
              <legend>出題範囲</legend>
              <UFormField name="major_categories">
                <div class="condition-field-heading">
                  <p>分野を複数選択できます</p>
                  <label class="all-selector">
                    <input v-model="allCategoriesSelected" type="checkbox" :indeterminate="someCategoriesSelected">
                    <span>全選択</span>
                  </label>
                </div>
                <div class="number-checkbox-grid category-checkbox-grid">
                  <label v-for="category in majorCategories" :key="category.value" :class="{ selected: selectedMajorCategories.includes(category.value) }">
                    <input v-model="selectedMajorCategories" type="checkbox" name="major-categories" :value="category.value">
                    <span>{{ category.label }}</span>
                  </label>
                </div>
              </UFormField>
            </fieldset>

            <fieldset class="condition-fieldset">
              <legend>対象模試</legend>
              <UFormField name="exam_numbers">
                <div class="condition-field-heading">
                  <p>複数選択できます</p>
                  <label class="all-selector">
                    <input v-model="allExamsSelected" type="checkbox" :indeterminate="someExamsSelected">
                    <span>全選択</span>
                  </label>
                </div>
                <div class="number-checkbox-grid exam-number-grid">
                  <label v-for="exam in availableExams" :key="exam.exam_number" :class="{ selected: selectedExamNumbers.includes(exam.exam_number) }">
                    <input v-model="selectedExamNumbers" type="checkbox" name="exam-numbers" :value="exam.exam_number">
                    <span>{{ exam.exam_number }}</span>
                  </label>
                </div>
              </UFormField>
            </fieldset>
          </div>

          <div class="condition-submit">
            <p v-if="hasConditionSelection">
              <span>選択中</span>
              {{ sortedSelectedExamNumbers.length }}模試・{{ sortedSelectedCategories.length }}分野
              <strong v-if="selectedQuestionCount !== null">{{ selectedQuestionCount }}問</strong>
              <small v-else-if="countLoading" role="status">問題数を確認中…</small>
              <small v-else-if="countError" role="status">問題数を取得できませんでした。開始時に再確認します。</small>
            </p>
            <p v-else class="selection-required">
              <span>選択内容を確認してください</span>
              出題範囲と対象模試を1つ以上選択してください
            </p>
            <div class="condition-actions">
              <button class="primary-link" type="submit" :disabled="!hasConditionSelection || startingPractice">
                <UIcon name="i-lucide-list-ordered" />
                問題番号順に始める
              </button>
              <button class="secondary-link" type="button" :disabled="!hasConditionSelection || startingPractice" @click="startConditionalPractice('random')">
                <UIcon name="i-lucide-shuffle" />
                ランダムに始める
              </button>
            </div>
          </div>
          <p v-if="startError" class="condition-error" role="alert">{{ startError }}</p>
        </UForm>
      </div>
      <div v-if="launcherMode === 'incorrect'" id="incorrect-mode-panel" class="launcher-panel" role="tabpanel" aria-labelledby="incorrect-mode-tab"><IncorrectReviewPanel /></div>
    </section>

    <section id="usage-guide" class="home-section policy-section" aria-labelledby="usage-guide-title">
      <div class="section-title">
        <h2 id="usage-guide-title" class="section-heading">
          <span>利用にあたって</span>
        </h2>
      </div>
      <dl class="usage-details">
        <div class="usage-row">
          <dt>{{ PAYMENTS_ENABLED ? (FREE_EXAM_MAX > 0 ? (FREE_EXAM_MAX === 1 ? '模擬試験1は無料' : `模擬試験1〜${FREE_EXAM_MAX}は無料`) : '会員資格に応じて演習') : 'すべての公開問題を無料で演習' }}</dt>
          <dd>
            <p>{{ PAYMENTS_ENABLED && FREE_EXAM_MAX === 0 ? '問題の演習にはプレミアム会員資格が必要です。' : '無料の公開問題はログインなしで利用できます。' }}解答履歴の保存にはログインが必要です。</p>
          </dd>
        </div>
        <div v-if="PAYMENTS_ENABLED" class="usage-row">
          <dt>{{ PRICE_LABEL }}（税込）／月</dt>
          <dd>
            <p>プレミアム会員は模擬試験{{ FREE_EXAM_MAX + 1 }}以降も利用できます。毎月自動更新されます。契約管理から解約できます。</p>
            <GradeLink class="usage-premium-link" to="/premium">
              <span>プレミアム会員について</span>
              <UIcon name="i-lucide-arrow-right" aria-hidden="true" />
            </GradeLink>
          </dd>
        </div>
        <div class="usage-row">
          <dt>根拠資料も確認</dt>
          <dd>
            <p>各問題の解説と、出題の根拠となる資料を確認できます。</p>
          </dd>
        </div>
      </dl>
    </section>

    <section class="home-section updates-section" aria-labelledby="updates-title">
      <div class="section-title"><h2 id="updates-title" class="section-heading">更新履歴</h2></div>
      <p v-if="updatesStatus === 'pending' || updatesStatus === 'idle'" role="status">更新履歴を読み込んでいます。</p>
      <div v-else-if="updatesStatus === 'error'" role="alert">
        更新履歴を読み込めませんでした。<button class="secondary-link" type="button" @click="reloadUpdates()">再読み込み</button>
      </div>
      <ul v-else-if="updates?.data.length" class="update-list">
        <li v-for="item in visibleUpdates" :key="item.id">
          <time :datetime="item.published_on">{{ item.published_on.replaceAll('-', '/') }}</time>
          <p>{{ item.content }}</p>
        </li>
      </ul>
      <p v-else>更新履歴はありません。</p>
      <button
        v-if="updatesStatus === 'success' && (updates?.data.length ?? 0) > initialUpdateCount && !showAllUpdates"
        class="secondary-link more-updates"
        type="button"
        @click="showAllUpdates = true"
      >さらに表示</button>
    </section>
  </div>
</template>

<style scoped>
.heritage-nav { display: flex; flex-wrap: wrap; gap: 8px 20px; }
.heritage-nav a { color: var(--teal-dark); text-decoration: underline; text-underline-offset: 4px; }
.heritage-eyebrow { margin: 0 0 14px; color: var(--teal-dark); font-size: 13px; font-weight: 800; letter-spacing: .08em; }
.preparation-notice { display: flex; align-items: flex-start; gap: 14px; margin: 0 clamp(18px, 6vw, 86px) 34px; padding: 22px; border: 1px solid var(--line); border-radius: 8px; background: var(--theme-soft); }
.preparation-notice > :deep(svg) { flex-shrink: 0; width: 24px; height: 24px; color: var(--teal-dark); }
.preparation-notice h2 { margin: 0 0 7px; font-size: 17px; }
.preparation-notice p { margin: 0; color: var(--muted); line-height: 1.8; }
.home-main { min-width: 0; background: var(--theme-soft); }
.practice-launcher {
  scroll-margin-top: calc(var(--site-navigation-height, var(--header-height)) + 20px);
  padding: 32px clamp(28px, 6vw, 86px) 58px;
  border-top: 1px solid var(--line);
  background: var(--theme-soft);
}
.launcher-heading { display: flex; align-items: end; justify-content: space-between; gap: 28px; }
.launcher-heading h2 { margin: 0; font-size: clamp(22px, 4vw, 30px); font-weight: 800; line-height: 1.3; }
.launcher-heading > p { max-width: 480px; margin: 0; color: var(--muted); line-height: 1.8; }
.section-heading { display: flex; align-items: center; gap: 10px; }
.section-heading::before { content: ''; flex: 0 0 4px; width: 4px; height: 26px; background: var(--teal-dark); }
.section-heading > span { min-width: 0; }
.launcher-tabs {
  width: min(600px, 100%);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 30px;
  border-bottom: 1px solid var(--line);
}
.launcher-tabs button {
  white-space: normal;
  overflow-wrap: anywhere;
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: transparent;
  color: var(--muted);
  font-weight: 800;
  cursor: pointer;
}
.launcher-tabs button.active { border-color: var(--teal); color: var(--teal-dark); }
.launcher-tabs :deep(svg) { width: 19px; height: 19px; }
.launcher-panel { padding-top: 28px; }
.exam-grid-heading {
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 14px;
}
.exam-grid-heading p { display: flex; align-items: baseline; gap: 10px; margin: 0; }
.exam-grid-heading strong { font-size: 16px; }
.exam-grid-heading span { color: var(--muted); font-size: 13px; font-weight: 700; }
.exam-grid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 8px; }
.exam-card {
  position: relative;
  height: 68px;
  display: grid;
  place-items: center;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  color: var(--ink);
  text-decoration: none;
  transition: border-color .15s, background .15s, transform .15s;
}
.exam-card:hover { border-color: var(--teal); background: var(--theme-soft); transform: translateY(-1px); }
.exam-card strong { color: var(--teal-dark); font-size: 20px; line-height: 1; transform: translateY(-1px); }
.exam-card :deep(.iconify) { position: absolute; top: 7px; right: 7px; width: 13px; height: 13px; color: var(--muted); }
.exam-card-development { align-content: center; gap: 4px; background: #f3f5f6; cursor: not-allowed; }
.exam-card-development:hover { border-color: var(--line); background: #f3f5f6; transform: none; }
.exam-card-development strong { color: var(--muted); }
.exam-card-development small { color: var(--muted); font-size: 10px; font-weight: 700; line-height: 1; }
.premium-info-link { display: inline-flex; align-items: center; gap: 5px; color: var(--teal-dark); font-size: 13px; font-weight: 800; }
.condition-error { margin: 0; padding: 16px 26px; color: #a23b2a; }
.condition-form { border: 1px solid var(--line); border-radius: 8px; background: #fff; }
.condition-fields { display: grid; gap: 28px; padding: 28px; }
.condition-fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
.condition-fieldset + .condition-fieldset { padding-top: 26px; border-top: 1px solid var(--line); }
.condition-fieldset legend { padding: 0; color: var(--ink); font-size: 17px; font-weight: 900; }
.condition-field-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 7px 0 13px;
}
.condition-field-heading p { margin: 0; color: var(--muted); font-size: 13px; }
.all-selector {
  min-height: 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 1px solid var(--line);
  border-radius: 5px;
  background: var(--theme-soft);
  color: var(--ink);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
}
.all-selector input { width: 17px; height: 17px; margin: 0; accent-color: var(--teal); }
.number-checkbox-grid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 8px; }
.number-checkbox-grid label {
  min-width: 0;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 6px;
  border: 1px solid var(--line);
  border-radius: 5px;
  background: #fff;
  color: var(--ink);
  font-weight: 900;
  cursor: pointer;
  transition: border-color .15s, background .15s;
}
.number-checkbox-grid label:hover { border-color: var(--teal); }
.number-checkbox-grid label.selected { border-color: var(--teal); background: var(--theme-soft); color: var(--teal-dark); }
.number-checkbox-grid input { width: 16px; height: 16px; flex: 0 0 16px; margin: 0; accent-color: var(--teal); }
.number-checkbox-grid.category-checkbox-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); }
.category-checkbox-grid label span { white-space: nowrap; }
.condition-submit {
  min-height: 82px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 26px;
  border-top: 1px solid var(--line);
  background: var(--theme-soft);
}
.condition-submit p { margin: 0; color: var(--ink); font-weight: 800; }
.condition-submit p span { display: block; margin-bottom: 3px; color: var(--muted); font-size: 11px; }
.condition-submit p strong { margin-left: 8px; color: var(--teal-dark); }
.condition-submit p small { display: block; margin-top: 4px; color: var(--muted); font-size: 12px; font-weight: 400; }
.condition-submit .selection-required { color: #a23b2a; }
.condition-actions { display: flex; flex: 0 0 auto; gap: 10px; }
.condition-actions button { white-space: nowrap; }
.condition-actions button:disabled { opacity: .45; cursor: not-allowed; }
.subject-label { white-space: nowrap; }
.overview-section {
  min-height: 280px;
  padding: 32px clamp(28px, 6vw, 86px);
  display: flex;
  align-items: center;
  background: #fff;
}
.overview-copy { max-width: 680px; }
.overview-copy h1 { margin: 0; font-size: clamp(22px, 4vw, 30px); font-weight: 800; line-height: 1.3; }
.overview-detail { margin: 12px 0 0; color: var(--muted); font-size: 16px; line-height: 1.9; }
.overview-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 20px 0 10px; }
.home-section { padding: 62px clamp(28px, 6vw, 86px); }
.section-title { display: flex; align-items: baseline; gap: 14px; margin-bottom: 26px; }
.section-title h2 { margin: 0; font-size: 30px; }
.more-updates { margin-top: 18px; }
.updates-section { background: var(--theme-soft); }
.update-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.update-list li { min-height: 68px; display: grid; grid-template-columns: 120px 1fr; align-items: center; gap: 18px; border-bottom: 1px solid var(--line); }
.update-list time { color: var(--teal-dark); font-weight: 800; }
.update-list p { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; color: var(--muted); }
.policy-section {
  scroll-margin-top: calc(var(--site-navigation-height, var(--header-height)) + 20px);
  background: #fff;
}
.usage-details { margin: 0; border-top: 1px solid var(--line); }
.usage-row {
  display: grid;
  grid-template-columns: minmax(180px, .3fr) minmax(0, 1fr);
  gap: 32px;
  padding: 26px 0;
  border-bottom: 1px solid var(--line);
}
.usage-row dt { color: var(--ink); font-size: 16px; font-weight: 700; line-height: 1.9; }
.usage-row dd { min-width: 0; margin: 0; color: var(--muted); font-size: 15px; line-height: 1.9; }
.usage-row p { margin: 0; }
.usage-premium-link {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  color: var(--teal-dark);
  font-size: 14px;
  font-weight: 700;
  text-decoration: underline;
  text-decoration-color: var(--line);
  text-underline-offset: 4px;
}
.usage-premium-link:hover { text-decoration-color: currentColor; }
.usage-premium-link:focus-visible { outline: 2px solid var(--teal-dark); outline-offset: 4px; }
.usage-premium-link :deep(.iconify) { flex: 0 0 16px; width: 16px; height: 16px; }

@media (max-width: 1100px) {
  .exam-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}

@media (max-width: 1200px) {
  .question-number-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}

@media (max-width: 960px) {
  .number-checkbox-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .usage-row { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}

@media (max-width: 640px) {
  .practice-launcher { padding: 32px 20px 38px; }
  .launcher-heading { align-items: flex-start; flex-direction: column; gap: 12px; }
  .launcher-heading h2 { font-size: 27px; }
  .launcher-heading > p { font-size: 14px; }
  .launcher-tabs { width: 100%; margin-top: 24px; }
  .exam-grid-heading { align-items: flex-start; flex-direction: column; gap: 8px; }
  .exam-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; }
  .exam-card { height: 68px; }
  .condition-fields { padding: 20px; }
  .condition-field-heading { align-items: flex-end; }
  .number-checkbox-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; }
  .number-checkbox-grid label { min-height: 46px; flex-direction: column; gap: 3px; padding: 5px 2px; }
  .number-checkbox-grid input { width: 15px; height: 15px; flex-basis: 15px; }
  .category-checkbox-grid label { flex-direction: row; gap: 8px; padding: 10px 8px; }
  .condition-submit { align-items: stretch; flex-direction: column; padding: 18px 20px 20px; }
  .condition-actions { width: 100%; flex-direction: column; }
  .condition-actions button { width: 100%; }
  .overview-section { min-height: auto; padding: 36px 20px; }
  .overview-actions { align-items: stretch; flex-direction: column; }
  .home-section { padding: 44px 20px; }
  .update-list li { grid-template-columns: 1fr; gap: 5px; padding: 15px 0; }
  .usage-row { padding: 22px 0; }
}
@media (max-width: 640px) { .launcher-tabs button { flex-direction: column; gap: 4px; padding: 8px 2px; font-size: .8125rem; line-height: 1.4; } }
</style>
