const pages = new Map([
  ['/', '世界遺産ラボ'],
  ['/grade2', '2級 学習ガイド'],
  ['/pre1', '準1級 学習ガイド'],
  ['/grade1', '1級 学習ガイド'],
  ['/exam-overview', '試験概要'],
])
export function measurementFrame(origin: string, pathname: string) {
  const path = pathname.replace(/\/$/, '') || '/'
  const title = pages.get(path)
  if (origin !== 'https://world-heritage.misato-lab.com' || !title) return null
  return `<!doctype html><meta name="referrer" content="no-referrer"><title>アクセス解析</title>
<script>
  const id = 'G-6HKW5ZYVLK'
  window.dataLayer = []
  function gtag() { window.dataLayer.push(arguments) }
  gtag('js', new Date())
  gtag('config', id, {
    page_location: ${JSON.stringify(origin + path)},
    page_title: ${JSON.stringify(title)},
    page_referrer: '',
    cookie_domain: 'world-heritage.misato-lab.com',
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  })
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
  document.head.append(script)
</script>`
}
