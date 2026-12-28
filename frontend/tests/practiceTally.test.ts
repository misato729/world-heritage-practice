import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ANONYMOUS_OWNER, clearTally, emptyTally, parseTally, recordTally, summarizeTally, tallyForOwner, weakestCategory,
} from '../app/utils/practiceTally.ts'

const at = (examNumber: number, questionNumber: number) => ({ examNumber, questionNumber })
const order = ['fundamentals', 'japan', 'other']
const sample = () => {
  let tally = emptyTally(ANONYMOUS_OWNER)
  tally = recordTally(tally, '2', at(1, 1), { correct: true, category: 'japan' })
  tally = recordTally(tally, '2', at(1, 2), { correct: false, category: 'fundamentals' })
  tally = recordTally(tally, '2', at(2, 1), { correct: false, category: 'japan' })
  return recordTally(tally, '1', at(1, 1), { correct: false, category: 'other' })
}

test('summary covers only the requested grade and positions, in category order', () => {
  assert.deepEqual(summarizeTally(sample(), '2', [at(1, 1), at(1, 2), at(1, 3)], order), {
    total: 3, answered: 2, correct: 1,
    categories: [{ code: 'fundamentals', answered: 1, correct: 0 }, { code: 'japan', answered: 1, correct: 1 }],
    incorrect: [at(1, 2)],
  })
})

test('answering again replaces the result, and finishing clears only that set', () => {
  const again = recordTally(sample(), '2', at(1, 2), { correct: true, category: 'fundamentals' })
  assert.equal(summarizeTally(again, '2', [at(1, 1), at(1, 2)], order).correct, 2)
  const cleared = clearTally(again, '2', [at(1, 1), at(1, 2)])
  assert.deepEqual(Object.keys(cleared.results).sort(), ['1:1.1', '2:2.1'])
})

test('anonymous answers follow a login, but never pass between people', () => {
  const tally = sample()
  const mine = tallyForOwner(tally, 'user-1')
  assert.deepEqual(mine.results, tally.results)
  assert.deepEqual(tallyForOwner(mine, 'user-2').results, {})
  assert.deepEqual(tallyForOwner(mine, ANONYMOUS_OWNER).results, {})
})

test('broken storage is ignored', () => {
  for (const raw of [null, '', '{', '[]', 'null', '{"owner":1,"results":{}}', '{"owner":"a","results":[]}']) assert.equal(parseTally(raw), null)
  assert.deepEqual(parseTally('{"owner":"a","results":{"2:1.1":{"correct":"yes"}}}'), { owner: 'a', results: {} })
  assert.deepEqual(parseTally(JSON.stringify(sample())), sample())
})

test('a weakest category is named only when one is clearly lowest', () => {
  const summary = (categories: { code: string, answered: number, correct: number }[]) => ({ total: 1, answered: 1, correct: 0, incorrect: [], categories })
  assert.equal(weakestCategory(summary([{ code: 'a', answered: 4, correct: 1 }, { code: 'b', answered: 4, correct: 3 }]))?.code, 'a')
  assert.equal(weakestCategory(summary([{ code: 'a', answered: 4, correct: 2 }, { code: 'b', answered: 2, correct: 1 }])), null)
  assert.equal(weakestCategory(summary([{ code: 'a', answered: 4, correct: 0 }])), null)
  assert.equal(weakestCategory(summary([])), null)
})
