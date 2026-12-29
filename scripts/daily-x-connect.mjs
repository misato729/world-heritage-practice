// Run once on the operator's Mac. No tokens in shell history, command arguments or files.
import { createServer } from 'node:http'
import { spawnSync } from 'node:child_process'
import { authorization, redirect, tokens, storeRefresh } from './daily-x-auth.mjs'

async function hidden(label) {
  const input = process.stdin
  if (!input.isTTY || !process.stdout.isTTY) throw Error()
  process.stdout.write(label + ' (非表示) > ')
  input.setRawMode(true)
  input.resume()
  try {
    return await new Promise((resolve, reject) => {
      let value = ''
      function read(chunk) {
        for (const c of chunk.toString()) {
          if (c === '\u0003' || c === '\u0004' || c === '\r' || c === '\n') {
            input.off('data', read)
            if ((c === '\r' || c === '\n') && /^\S{12,}$/.test(value)) resolve(value)
            else reject(Error())
            return
          }
          if (c === '\u007f') value = value.slice(0, -1)
          else value += c
        }
      }
      input.on('data', read)
    })
  } finally {
    input.setRawMode(false)
    input.pause()
    process.stdout.write('\n')
  }
}

async function connect() {
  if (spawnSync('gh', ['secret', 'list', '--repo', 'misato729/world-heritage-practice'], { stdio: 'ignore' }).status !== 0) {
    console.error('GitHub CLI のログインとリポジトリの権限を確認してください。')
    return false
  }
  const env = { X_CLIENT_ID: await hidden('X Client ID'), X_CLIENT_SECRET: await hidden('X Client Secret') }
  const flow = authorization(env.X_CLIENT_ID)
  return new Promise((resolve, reject) => {
    let used = false
    const server = createServer(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('Referrer-Policy', 'no-referrer')
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      let grant
      try {
        if (used || req.method !== 'GET' || req.headers.host !== new URL(redirect).host ||
            !req.url?.startsWith('/callback?')) throw Error()
        grant = flow.exchange('http://' + req.headers.host + req.url)
      } catch {
        res.writeHead(400).end('認可を確認できません。')
        return
      }
      used = true
      clearTimeout(timer)
      server.close()
      try {
        const pair = await tokens(env, grant)
        const me = await fetch('https://api.x.com/2/users/me', {
          headers: { Authorization: 'Bearer ' + pair.access_token },
          redirect: 'error', signal: AbortSignal.timeout(15000),
        })
        if (!me.ok || (await me.json()).data?.username?.toLowerCase() !== 'misato729_lab') throw Error()
        storeRefresh(pair.refresh_token)
        res.end('投稿先を確認し、GitHub Secrets に登録しました。投稿はしていません。')
        resolve(true)
      } catch {
        res.writeHead(502).end('認可、Xの利用残高、投稿先、GitHubの登録権限を確認してください。')
        resolve(false)
      }
    })
    const timer = setTimeout(() => { server.close(); resolve(false) }, 180000)
    server.on('error', () => { clearTimeout(timer); reject(Error()) })
    server.listen(18729, '127.0.0.1', () => {
      console.log('ブラウザで @misato729_lab の認可を完了してください。')
      if (spawnSync('open', [flow.url.href], { stdio: 'ignore' }).status !== 0) {
        clearTimeout(timer)
        server.close()
        resolve(false)
      }
    })
  })
}

if (await connect().catch(() => false)) console.log('登録完了。自動投稿の設定は変更していません。')
else {
  console.error('登録を確認できませんでした。')
  process.exitCode = 1
}
