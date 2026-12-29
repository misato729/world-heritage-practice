import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { blockText, heritageLinks, heritageMatcher, MAX_HERITAGE_LINKS } from '../app/utils/heritageLinks.ts'
import { heritageNamesSchema } from '../shared/schemas/heritage-names.ts'
import type { Block } from '../shared/schemas/content.ts'

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const names = heritageNamesSchema.parse(read('../public/data/heritage-site-names-ja.json'))
const idsIn = heritageMatcher(names)
const text = (value: string): Block[] => [{ type: 'text', text: value }]
const choice = (id: number, value: string) => ({ id, content_blocks: text(value) })

test('every name entry belongs to a site on the map, and every site has a name', () => {
  const ids = read('../public/data/world-heritage-sites.json').sites.map((site: { id: number }) => String(site.id))
  assert.deepEqual(Object.keys(names).sort(), ids.sort())
})

test('site names are found with or without quotation marks and in different spellings', () => {
  assert.deepEqual(idsIn('『姫路城』と白神山地、屋久島'), [661, 663, 662])
  assert.deepEqual(idsIn('東大寺の大仏殿'), [870])
  assert.deepEqual(idsIn('フォン・ニャ－ケ・バン国立公園とヒン・ナム・ノー国立公園'), idsIn('フォン・ニャーケ・バン国立公園とヒン・ナム・ノー国立公園'))
  assert.deepEqual(idsIn('『イグアス国立公園』'), [303, 355])
})

test('longer names win and parts of other words are ignored', () => {
  assert.deepEqual(idsIn('マラケシュの旧市街'), [331])
  assert.deepEqual(idsIn('ローマ帝国の境界線：低地ゲルマニアのリーメス').length, 1)
  assert.deepEqual(idsIn('クレオペトラとヴェネツィア憲章、ポルトガル'), [])
  assert.deepEqual(idsIn('ブダペスト宣言、カルタヘナ議定書、ポンペイ島、ポルト・モリトー、サン・ルイス・ポトシ、フランシスコ・デ・トレド'), [])
  assert.deepEqual(idsIn('ゴシック様式、ケベック宣言、ペルガモン博物館、石炭紀のガラパゴス、北欧のヴェルサイユ'), [])
  assert.deepEqual(idsIn('シェーンブルン宮殿、カルナック神殿、マウルブロン、東照宮'), [786, 87, 546, 913])
})

test('links start with the question and the correct choice, without duplicates or an endless list', () => {
  const question = {
    content_blocks: [
      { type: 'rich_text', variant: 'passage', runs: [{ type: 'text', text: '知床の紹介文' }] } as Block,
      ...text('『姫路城』と同じ年に登録されたものはどれか。'),
    ],
    choices: [choice(1, '厳島神社'), choice(2, '法隆寺地域の仏教建造物群')],
  }
  const answered = { question, correctChoice: question.choices[1]!, explanation: text('姫路城と法隆寺は1993年、厳島神社は1996年。') }
  assert.deepEqual(heritageLinks(answered, names).map(link => link.id), [661, 660, 776])
  assert.equal(heritageLinks(answered, names)[0]!.name, '姫路城')

  const many = text('姫路城、屋久島、白神山地、厳島神社、知床、富士山、小笠原諸島、佐渡島の金山')
  assert.equal(heritageLinks({ ...answered, explanation: many }, names).length, MAX_HERITAGE_LINKS)
})

test('a shared passage is used only when the question itself names no site', () => {
  const passage: Block = { type: 'rich_text', variant: 'passage', runs: [{ type: 'text', text: '知床の' }, { type: 'underline', text: '紹介文' }] }
  const correctChoice = choice(1, '10件')
  const question = { content_blocks: [passage, ...text('件数はどれか。')], choices: [correctChoice] }
  assert.deepEqual(heritageLinks({ question, correctChoice, explanation: text('10件である。') }, names).map(link => link.id), [1193])
  assert.deepEqual(heritageLinks({ question: { ...question, content_blocks: text('件数はどれか。') }, correctChoice, explanation: text('10件である。') }, names), [])
})

test('text is collected from table and image blocks too', () => {
  assert.equal(blockText([{ type: 'table', headers: ['A'], rows: [['B']] } as Block, { type: 'image', alt: 'C' } as Block]), 'A\nB\nC')
})
