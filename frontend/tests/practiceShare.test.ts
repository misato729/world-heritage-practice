import test from 'node:test'
import assert from 'node:assert/strict'
import { practicePost } from '../app/utils/practiceShare.ts'
import { measurementFrame } from '../app/utils/measurement.ts'
import { emptyTally, recordTally, summarizeTally } from '../app/utils/practiceTally.ts'

const origin = 'https://world-heritage.misato-lab.com'
const target = origin + '/pre1'
const results = { total: 60, answered: 3, correct: 2, incorrect: [{ questionNumber: 43 }], owner: 'private-user' }

test('only the answered subset counts and sharing never finalizes the attempt', () => {
  const positions = [1, 2, 3].map(questionNumber => ({ examNumber: 1, questionNumber }))
  const first = recordTally(emptyTally('anonymous'), '2', positions[0]!, { correct: false, category: 'japan' })
  const preview = summarizeTally(first, '2', positions, [])
  assert.equal(practicePost(preview, '2級', true, origin + '/grade2').score?.percent, 0)
  const next = recordTally(first, '2', positions[1]!, { correct: true, category: 'japan' })
  const after = summarizeTally(next, '2', positions, [])
  assert.equal(practicePost(after, '2級', true, origin + '/grade2').score?.percent, 50)
  assert.throws(() => practicePost({ answered: 0, correct: 0, total: 3 }, '2級', false, target))
})

test('amount-only card and X intent are identical regardless of correctness', () => {
  const hidden = practicePost(results, '準1級', false, target)
  assert.deepEqual(hidden, practicePost({ ...results, correct: 0 }, '準1級', false, target))
  assert.equal(hidden.score, null)
  assert.doesNotMatch(hidden.text, /正解|正答率|%|private-user|43/)
  const visible = practicePost(results, '準1級', true, target)
  assert.equal(visible.score?.percent, 67)
  const params = new URL(visible.href).searchParams
  assert.match(params.get('text')!, /2問正解（正答率67%）/)
  assert.equal(params.get('url'), target + '?utm_source=x&utm_medium=social&utm_campaign=practice_share')
  assert.doesNotMatch(visible.text, /private-user|43/)
})

test('analytics uses only the fixed campaign and never copies the incoming query', () => {
  const post = practicePost(results, '準1級', false, target)
  const url = new URL(new URL(post.href).searchParams.get('url')!)
  const html = measurementFrame(origin, url.pathname, url.search + '&token=private-user')!
  assert.match(html, /campaign_name: 'practice_share'/)
  assert.doesNotMatch(html, /private-user|token=|utm_source=/)
  assert.doesNotMatch(measurementFrame(origin, '/', '?utm_source=x')!, /campaign_name/)
  assert.equal(measurementFrame(origin, '/practice/1/1', url.search), null)
})
