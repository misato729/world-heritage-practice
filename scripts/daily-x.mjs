import { tokens, storeRefresh } from './daily-x-auth.mjs'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import pool from '../content/daily/grade2.json' with { type: 'json' }

const site = 'https://world-heritage.misato-lab.com'
const dateJST = (now = Date.now()) => new Date(now + 9 * 3600000).toISOString().slice(0, 10)

export function formatPost(item, date) {
  const row = pool.questions.find(q => q.id === item.id)
  if (!row || row.choices.length !== 4 || new Set(row.choices).size !== 4 ||
      [row.stem, ...row.choices].some(s => !s.trim() || /[\r\n]/.test(s)) || item.date !== date || row.stem !== item.stem ||
      JSON.stringify(row.choices) !== JSON.stringify(item.choices)) throw new Error('Question mismatch')
  const text = [date.slice(5).replace('-', '/') + ' 今日の一問', row.stem,
    '', '正解・解説は世界遺産ラボで！'].join('\n')
  if (row.choices.some(option => [...option].length > 25)) throw new Error('Invalid poll option')
  // Conservative count for the plain Japanese text in this pool.
  if ([...text].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 1 : 2), 0) > 280 ||
      /https?:|[@＠]|[a-z0-9-]+\.[a-z]{2,}\b/iu.test([text, ...row.choices].join('\n'))) throw new Error('Invalid post')
  return { text, options: [...row.choices] }
}

// X accepts only whole minutes. Target the last minute of the JST day.
export function pollMinutes(date, now) {
  const end = Date.parse(date + 'T23:59:00+09:00')
  const minutes = Math.ceil((end - now) / 60000)
  if (dateJST(now) !== date || !Number.isInteger(minutes) || minutes < 5) {
    throw new Error('Poll deadline passed')
  }
  return minutes
}

async function get(request, url, options = {}) {
  const res = await request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  return res.json()
}

export async function checkQuestion(request = fetch, date = dateJST()) {
  return formatPost(await get(request, site + '/api/v1/daily-question'), date)
}

export function canPublish(env) {
  return env.GITHUB_EVENT_NAME === 'schedule' && env.GITHUB_RUN_ATTEMPT === '1' &&
    env.GITHUB_REPOSITORY === 'misato729/world-heritage-practice' &&
    env.GITHUB_REF === 'refs/heads/main' && env.DAILY_X_ENABLED === 'true'
}

export async function publish(env, request = fetch, now = Date.now, save = storeRefresh, wait = delay) {
  if (!canPublish(env)) throw new Error('Not scheduled')
  if (!['X_CLIENT_ID', 'X_CLIENT_SECRET', 'X_REFRESH_TOKEN', 'X_SECRET_WRITER'].every(k => env[k]?.trim())) {
    throw new Error('Missing X credentials')
  }
  const start = now()
  const date = dateJST(start)
  if (date !== env.POST_DATE) throw new Error('Wrong scheduled day')
  pollMinutes(date, start)
  const { text, options } = await checkQuestion(request, date)
  const pair = await tokens(env, { grant_type: 'refresh_token', refresh_token: env.X_REFRESH_TOKEN }, request)
  if (pair.refresh_token !== env.X_REFRESH_TOKEN) await save(pair.refresh_token, env.X_SECRET_WRITER)
  const Authorization = 'Bearer ' + pair.access_token
  const me = 'https://api.x.com/2/users/me'
  const user = await get(request, me, { headers: { Authorization } })
  if (user.data?.username?.toLowerCase() !== 'misato729_lab') throw new Error('Wrong user or date')
  // Leave room for the 15s request timeout before the next minute begins.
  let sending = now()
  const remaining = 60000 - sending % 60000
  if (remaining <= 16000) {
    await wait(remaining + 100)
    sending = now()
  }
  if (date !== dateJST(sending) || sending % 60000 >= 44000) throw new Error('Wrong user or date')
  const url = 'https://api.x.com/2/tweets'
  const response = await get(request, url, {
    method: 'POST', headers: { Authorization, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, poll: { options, duration_minutes: pollMinutes(date, sending) } }),
  })
  if (!response.data?.id) throw new Error('Unconfirmed post')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv[2] === '--check'
  try {
    if (check) {
      await checkQuestion()
      console.log('Daily question verified. No X requests made.')
    } else {
      if (process.argv.length !== 2) throw new Error('Not scheduled')
      await publish(process.env)
      console.log('Daily post confirmed')
    }
  } catch {
    console.error(check ? 'Daily question check failed. No X requests made.' :
      'Daily post failed or unconfirmed. Check account before any manual retry.')
    process.exitCode = 1
  }
}
