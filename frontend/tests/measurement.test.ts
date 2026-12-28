import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { measurementFrame } from '../app/utils/measurement.ts'

const origin = 'https://world-heritage.misato-lab.com'
test('restrict analytics to public production pages', () => {
  for (const path of ['/practice/1/1','/admin','/history','/login','/account','/premium/complete','/reset-password','/grade1?token=test','/#secret','/signup','/favorites']) {
    assert.equal(measurementFrame(origin, path), null)
  }
  assert.equal(measurementFrame('https://preview.example.com', '/'), null)
})

test('one config per frame, canonical URLs only, no referrer or advertising', () => {
  for (const path of ['/','/grade1','/grade2','/pre1','/exam-overview']) {
    const html = measurementFrame(origin, path === '/' ? path : path + '/')!
    const scripts: { src: string }[] = []
    const window = {} as { dataLayer: IArguments[] }
    runInNewContext(html.split('<script>')[1]!.split('</script>')[0]!, {
      window, document: { createElement: () => ({}), head: { append: (s: {src:string}) => scripts.push(s) } },
    })
    assert.deepEqual(scripts.map(s => s.src), ['https://www.googletagmanager.com/gtag/js?id=G-6HKW5ZYVLK'])
    assert.equal(window.dataLayer.length, 2)
    const config = window.dataLayer[1]!
    assert.equal(config[0], 'config')
    assert.equal(config[2].page_location, origin + path)
    assert.equal(config[2].page_referrer, '')
    assert.equal(config[2].allow_google_signals, false)
    assert.equal(config[2].allow_ad_personalization_signals, false)
  }
})
