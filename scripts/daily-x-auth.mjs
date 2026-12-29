import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'

export const redirect = 'http://127.0.0.1:18729/callback'
const repo = 'misato729/world-heritage-practice'
const scopes = ['tweet.read', 'tweet.write', 'users.read', 'offline.access']

export function authorization(client) {
  const verifier = randomBytes(48).toString('base64url')
  const state = randomBytes(32).toString('base64url')
  const url = new URL('https://x.com/i/oauth2/authorize')
  url.search = new URLSearchParams({
    response_type: 'code', client_id: client, redirect_uri: redirect, scope: scopes.join(' '),
    state, code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  })
  return { url, exchange(callback) {
    const result = new URL(callback)
    const code = result.searchParams.get('code')
    if (result.origin + result.pathname !== redirect || !code || result.searchParams.get('state') !== state ||
        result.searchParams.has('error')) throw new Error('Invalid callback')
    return { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier }
  } }
}

export async function tokens(env, grant, request = fetch) {
  const basic = Buffer.from(env.X_CLIENT_ID + ':' + env.X_CLIENT_SECRET).toString('base64')
  const response = await request('https://api.x.com/2/oauth2/token', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Basic ' + basic, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...grant, client_id: env.X_CLIENT_ID }),
  })
  if (!response.ok) throw new Error('X authorization failed')
  const result = await response.json()
  if (result.token_type?.toLowerCase() !== 'bearer' ||
      ![result.refresh_token, result.access_token].every(s => typeof s === 'string' && /^\S+$/.test(s)) ||
      (result.scope && !scopes.every(s => result.scope.split(' ').includes(s)))) throw new Error('Incomplete X authorization')
  return result
}

// gh encrypts the new value for GitHub. Never pass it through arguments or logs.
export function storeRefresh(value, writer) {
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, GH_PROMPT_DISABLED: '1' }
  if (writer) env.GH_TOKEN = writer
  const result = spawnSync('gh', ['secret', 'set', 'X_REFRESH_TOKEN', '--repo', repo], {
    env, input: value, stdio: ['pipe', 'ignore', 'ignore'], timeout: 20000,
  })
  if (result.status !== 0) throw new Error('Secret update failed')
}
