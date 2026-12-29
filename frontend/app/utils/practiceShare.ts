import type { PracticeSummary } from './practiceTally.ts'

export const practiceCampaign = { utm_source: 'x', utm_medium: 'social', utm_campaign: 'practice_share' }

export function practicePost(summary: Pick<PracticeSummary, 'answered' | 'correct' | 'total'>,
  label: string, includeScore: boolean, destination: string) {
  const { answered, correct, total } = summary
  if (!answered || answered > total || correct < 0 || correct > answered) throw new Error('Invalid practice totals')
  const score = includeScore ? { correct, percent: Math.round(correct / answered * 100) } : null
  const progress = answered === total ? '全問解答' : '演習中'
  const message = [
    `世界遺産検定${label}の勉強記録 🌏`,
    `世界遺産ラボで${answered}問解きました！`,
    ...(score ? [`${score.correct}問正解（正答率${score.percent}%）`] : []),
    '#世界遺産検定 #せかけん #世界遺産ラボ',
  ].join('\n')
  const url = new URL(destination)
  url.search = new URLSearchParams(practiceCampaign).toString()
  url.hash = ''
  const intent = new URLSearchParams({ text: message, url: url.href })
  return { answered, label, progress, score, text: message + '\n' + url.href, href: 'https://twitter.com/intent/tweet?' + intent }
}
