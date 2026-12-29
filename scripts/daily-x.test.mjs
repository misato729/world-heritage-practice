import assert from 'node:assert/strict'
import { test } from 'node:test'
import pool from '../content/daily/grade2.json' with { type: 'json' }
import { dailyQuestion } from '../frontend/server/services/daily-question.ts'
import { authorization } from './daily-x-auth.mjs'
import { canPublish, checkQuestion, formatPost, pollMinutes, publish } from './daily-x.mjs'

const date = '2026-12-29'
const at = time => Date.parse(date + 'T' + time + '+09:00')
const morning = () => at('08:07:00')
const env = {
  GITHUB_EVENT_NAME: 'schedule', GITHUB_RUN_ATTEMPT: '1', DAILY_X_ENABLED: 'true',
  GITHUB_REPOSITORY: 'misato729/world-heritage-practice', GITHUB_REF: 'refs/heads/main',
  X_CLIENT_ID: 'test', X_CLIENT_SECRET: 'test', X_REFRESH_TOKEN: 'test', X_SECRET_WRITER: 'test', POST_DATE: date,
}
const creds = { access_token: 'synthetic', refresh_token: 'test', token_type: 'bearer' }
const endpoint = 'https://api.x.com/2/oauth2/token'
const item = { ...pool.questions[0], date }
test('all 30 questions use four ordered poll options without answer data or links', () => {
  assert.equal(pool.questions.length, 30)
  for (const row of pool.questions) {
    const draft = formatPost({ ...row, date }, date)
    assert.ok(draft.text === ['12/29 今日の一問', row.stem, '', '正解・解説は世界遺産ラボで！'].join('\n'))
    assert.ok(JSON.stringify(draft.options) === JSON.stringify(row.choices))
    assert.ok(draft.options.length === 4 && draft.options.every(s => [...s].length <= 25))
  }
})

test('JST poll ends in the final minute, even for delayed runs and year boundaries', () => {
  assert.equal(pollMinutes(date, morning()), 952)
  assert.equal(pollMinutes(date, at('09:08:23')), 891)
  assert.equal(pollMinutes(date, at('23:54:00')), 5)
  assert.throws(() => pollMinutes(date, at('23:55:00')), /deadline/)
  assert.throws(() => pollMinutes(date, at('23:59:00')), /deadline/)
  assert.equal(pollMinutes('2027-01-01', Date.parse('2026-12-31T23:07:00Z')), 952)
})

test('reject stale or changed questions', () => {
  assert.throws(() => formatPost(item, '2026-12-30'))
  assert.throws(() => formatPost({ ...item, choices: [...item.choices].reverse() }, date))
})
test('no post on account mismatch, one post on match, no credentials sent to site', async () => {
  const posted = []
  let username = 'another_account'
  async function request(url, options) {
    if (url === 'https://world-heritage.misato-lab.com/api/v1/daily-question') {
      assert.equal(options.headers, undefined)
      return Response.json(item)
    }
    if (url === endpoint) return Response.json(creds)
    assert.ok(options.headers.Authorization === 'Bearer synthetic')
    if (url === 'https://api.x.com/2/users/me') return Response.json({ data: { username } })
    assert.equal(url, 'https://api.x.com/2/tweets')
    assert.equal(options.method, 'POST')
    posted.push(JSON.parse(options.body))
    return Response.json({ data: { id: '1' } })
  }
  await assert.rejects(publish(env, request, morning))
  assert.equal(posted.length, 0)
  username = 'misato729_lab'
  const clocks = [morning(), at('08:10:15')]
  await publish(env, request, () => clocks.shift())
  assert.ok(JSON.stringify(posted) === JSON.stringify([{
    text: formatPost(item, date).text, poll: { options: item.choices, duration_minutes: 949 },
  }]))
  const late = [at('23:54:59'), at('23:55:00')]
  await assert.rejects(publish(env, request, () => late.shift()), /deadline/)
  assert.equal(posted.length, 1)
  const boundary = [morning(), at('08:07:58'), at('08:08:00')]
  await publish(env, request, () => boundary.shift(), undefined, async ms => assert.equal(ms, 2100))
  assert.equal(posted[1].poll.duration_minutes, 951)
})

test('only the first enabled schedule on the intended main branch may post', () => {
  const schedule = {
    GITHUB_EVENT_NAME: 'schedule', GITHUB_RUN_ATTEMPT: '1', DAILY_X_ENABLED: 'true',
    GITHUB_REPOSITORY: 'misato729/world-heritage-practice', GITHUB_REF: 'refs/heads/main',
  }
  assert.ok(canPublish(schedule))
  for (const [key, value] of Object.entries({
    GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_RUN_ATTEMPT: '2', DAILY_X_ENABLED: 'false',
    GITHUB_REPOSITORY: 'fork/example', GITHUB_REF: 'refs/heads/test',
  })) {
    assert.ok(!canPublish({ ...schedule, [key]: value }))
    assert.ok(!canPublish({ ...schedule, [key]: undefined }))
  }
})

test('check mode only reads the public site for all 30 JST days', async () => {
  const seen = new Set()
  for (let n = 0; n < 30; n++) {
    const row = dailyQuestion(Date.parse('2026-12-29T08:07:00+09:00') + n * 86400000)
    let calls = 0
    const { text, options } = await checkQuestion(async (url, options) => {
      calls++
      assert.equal(url, 'https://world-heritage.misato-lab.com/api/v1/daily-question')
      assert.ok(!options.headers && !options.method && options.redirect === 'error')
      return Response.json(row)
    }, row.date)
    assert.equal(calls, 1)
    assert.ok(text.includes(row.stem) && row.choices.every((s, i) => options[i] === s))
    seen.add(row.id)
  }
  assert.equal(seen.size, 30)
})

test('fail closed before sending on missing secrets, date rollover or failed lookup', async () => {
  let calls = 0
  const request = async (url, options) => {
    calls++
    if (url === endpoint) return Response.json(creds)
    if (options.method) throw new Error('unexpected write')
    return Response.json(calls === 1 ? item : { data: { username: 'misato729_lab' } })
  }
  await assert.rejects(publish({ ...env, GITHUB_EVENT_NAME: 'workflow_dispatch' }, request, morning), /Not scheduled/)
  await assert.rejects(publish({ ...env, X_REFRESH_TOKEN: '' }, request, morning), /Missing/)
  await assert.rejects(publish(env, request, () => morning() + 86400000), /scheduled day/)
  await assert.rejects(publish(env, request, () => at('23:55:00')), /deadline/)
  assert.equal(calls, 0)
  const dates = [morning(), morning() + 86400000]
  await assert.rejects(publish(env, request, () => dates.shift()), /Wrong user or date/)
  assert.equal(calls, 3)
  await assert.rejects(publish(env, async () => new Response(null, { status: 503 }), morning), /HTTP 503/)
})

test('an ambiguous X response never causes an automatic retry', async () => {
  for (const mode of ['timeout', 'no-id', 'rate-limit']) {
    let posts = 0
    await assert.rejects(publish(env, async (url, options) => {
      if (url.endsWith('/daily-question')) return Response.json(item)
      if (url === endpoint) return Response.json(creds)
      if (url.endsWith('/me')) return Response.json({ data: { username: 'misato729_lab' } })
      assert.equal(options.method, 'POST')
      assert.equal(options.redirect, 'error')
      posts++
      if (mode === 'timeout') throw new Error('timeout')
      if (mode === 'rate-limit') return new Response(null, { status: 429 })
      return Response.json({})
    }, morning))
    assert.equal(posts, 1)
  }
})

test('PKCE binds authorization to this loopback callback and state', () => {
  const flow = authorization('test')
  const query = flow.url.searchParams
  const cb = query.get('redirect_uri') + '?code=test&state=' + query.get('state')
  assert.equal(query.get('code_challenge_method'), 'S256')
  assert.equal(flow.exchange(cb).grant_type, 'authorization_code')
  assert.throws(() => flow.exchange(cb + 'wrong'))
  assert.throws(() => flow.exchange(cb.replace('127.0.0.1', 'example.org')))
})

test('refresh is persisted before use and persistence failure stops the post', async () => {
  const actions = []
  const request = async (url, options) => {
    if (url.endsWith('/daily-question')) return Response.json(item)
    if (url === endpoint) {
      assert.equal(options.body.get('grant_type'), 'refresh_token')
      assert.ok(options.headers.Authorization.startsWith('Basic '))
      return Response.json({ ...creds, refresh_token: 'rotated' })
    }
    actions.push(url.endsWith('/me') ? 'verify' : 'post')
    return Response.json({ data: { username: 'misato729_lab', id: '1' } })
  }
  await assert.rejects(publish(env, request, morning, () => { throw Error('storage') }), /storage/)
  await publish(env, request, morning, value => { if (value === 'rotated') actions.push('saved') })
  assert.deepEqual(actions, ['saved', 'verify', 'post'])
})
