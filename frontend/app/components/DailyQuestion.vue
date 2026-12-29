<script setup lang="ts">
type Question = { id: string, date: string, stem: string, choices: string[], remaining: number }
type Result = { correct: number, explanation: string, source: string }
const { $api } = useNuxtApp()
const question = ref<Question>()
const selected = ref<number>()
const result = ref<Result>()
const error = ref('')
const loading = ref(false)
let timer: ReturnType<typeof setTimeout>
let deadline = 0
let active = true

async function load() {
  if (loading.value || !active) return
  clearTimeout(timer)
  loading.value = true
  error.value = ''
  question.value = undefined
  selected.value = undefined
  result.value = undefined
  try {
    const data = await $api<Question>('/api/v1/daily-question', { timeout: 12000 })
    if (!active) return
    question.value = data
    deadline = Date.now() + data.remaining
    timer = setTimeout(load, data.remaining)
  } catch {
    error.value = '問題を読み込めませんでした。'
  } finally {
    loading.value = false
  }
}

function resume() {
  if (!document.hidden && Date.now() >= deadline) void load()
}
onMounted(() => {
  void load()
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('pageshow', resume)
})
onBeforeUnmount(() => {
  active = false
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', resume)
  window.removeEventListener('pageshow', resume)
})

async function answer(choice: number) {
  const current = question.value
  if (!current || selected.value) return
  selected.value = choice
  error.value = ''
  try {
    const response = await $api<Result>('/api/v1/daily-question', {
      method: 'POST', body: { id: current.id, date: current.date, choice }, timeout: 12000,
    })
    if (current === question.value) result.value = response
  } catch (e) {
    if (current !== question.value) return
    if ((e as { status?: number }).status === 409) return load()
    selected.value = undefined
    error.value = '採点できませんでした。もう一度選んでください。'
  }
}
</script>

<template>
  <section id="daily-question" aria-labelledby="daily-title">
    <header>
      <h2 id="daily-title">今日の一問</h2>
      <span>2級レベル</span>
      <time v-if="question" :datetime="question.date">{{ Number(question.date.slice(5, 7)) }}月{{ Number(question.date.slice(8)) }}日</time>
    </header>
    <p v-if="loading" role="status">問題を読み込んでいます…</p>
    <template v-if="question">
      <p class="stem">{{ question.stem }}</p>
      <div class="answers">
        <button v-for="(option, i) in question.choices" :key="i" type="button"
          :disabled="!!selected" :class="{ chosen: selected === i + 1, correct: result?.correct === i + 1 }"
          @click="answer(i + 1)">
          <b>{{ '①②③④'[i] }}</b>{{ option }}
          <small v-if="selected === i + 1">選択</small>
        </button>
      </div>
      <div role="status">
        <div v-if="result" class="feedback">
          <strong>{{ selected === result.correct ? '正解！' : '不正解' }}　正答は{{ '①②③④'[result.correct - 1] }} {{ question.choices[result.correct - 1] }}</strong>
          <p>{{ result.explanation }}</p>
          <small>出典　{{ result.source }}</small>
        </div>
        <p v-else-if="selected">採点中…</p>
      </div>
    </template>
    <p v-if="error" role="alert">{{ error }} <button v-if="!question" type="button" @click="load">再読み込み</button></p>
  </section>
</template>

<style scoped>
section {
  background: white; padding: 30px clamp(18px, 6vw, 86px) 36px;
  scroll-margin-top: calc(var(--site-navigation-height, var(--header-height)) + 20px);
  border-top: 1px solid var(--line);
}
header, button { display: flex; align-items: center; gap: 10px; }
h2 { font-size: clamp(21px, 3vw, 26px); font-weight: 800; }
span { padding: 3px 10px; border-radius: 20px; background: var(--theme-soft); color: var(--teal-dark); font-size: 13px; font-weight: 700; }
time { margin-left: auto; color: var(--muted); font-size: 14px; }
.stem { margin: 16px 0; line-height: 1.85; font-weight: 600; }
.answers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
button { border: 1px solid var(--line); border-radius: 9px; padding: 12px 15px; text-align: left; line-height: 1.55; }
button:enabled { cursor: pointer; }
b, strong { color: var(--teal-dark); }
button:enabled:hover, .correct { border-color: var(--teal); background: var(--theme-soft); }
.chosen { box-shadow: inset 0 0 0 1px currentColor; }
button small { margin-left: auto; white-space: nowrap; }
.feedback { margin-top: 16px; padding: 18px; border-radius: 10px; background: var(--theme-soft); line-height: 1.8; overflow-wrap: anywhere; }
.feedback p { margin: 6px 0; }
.feedback small { color: var(--muted); }
@media (max-width: 720px) { .answers { grid-template-columns: 1fr; } }
</style>
