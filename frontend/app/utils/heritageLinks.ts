import type { Block } from '../../shared/schemas/content.ts'
import type { HeritageNames } from '../../shared/schemas/heritage-names.ts'

export type HeritageLink = { id: number, name: string }

export function blockText(blocks: Block[]): string {
  return blocks.flatMap(block => [
    block.title, block.text, block.runs?.map(run => run.text).join(''), block.caption, block.alt,
    ...(block.cells ?? []), ...(block.headers ?? []), ...(block.rows ?? []).flat(),
  ]).filter(Boolean).join('\n')
}

// Spacing, quotation marks, dash variants and hiragana/katakana "へ" differ between manuscripts.
const normalize = (value: string) => value.normalize('NFKC').replace(/[ 『』]/g, '').replace(/[‐‑‒–—―−]/g, '-').replace(/ヘ/g, 'へ')
// Documents, people and other places that contain the name of a site.
const LOOKALIKES = /[ァ-ヶー・へ]+(宣言|憲章|議定書|メモランダム|条約)|ポンペイ島|ポルト・モリ(ス|トー)|サン・ルイス・ポトシ|ペルガモン博物館|(石炭紀|メキシコ)のガラパゴス|北欧のヴェルサイユ|ヴォルガ・ボルガル|サマルカンドで開|(フランシスコ|バウティスタ)・デ・トレド/g
const KATAKANA = /[ァ-ヶー]/
const KANJI = /[一-龠々]/

/** Find the heritage sites named in a text, in order of appearance. */
export function heritageMatcher(names: HeritageNames) {
  const idsByName = new Map<string, number[]>()
  for (const [id, list] of Object.entries(names)) {
    for (const key of new Set(list.map(normalize))) idsByName.set(key, [...(idsByName.get(key) ?? []), Number(id)])
  }
  // Longest first: a found name is blanked out so that shorter names inside it do not match again.
  const entries = [...idsByName].sort(([a], [b]) => b.length - a.length)

  return (value: string): number[] => {
    let text = normalize(value).replace(LOOKALIKES, word => '\0'.repeat(word.length))
    const found: { ids: number[], at: number }[] = []
    for (const [name, ids] of entries) {
      for (let at = text.indexOf(name); at >= 0; at = text.indexOf(name, at + 1)) {
        const before = text[at - 1] ?? ''
        const after = text[at + name.length] ?? ''
        // Not part of a longer word: "ペトラ" in "クレオペトラ", or a two-letter name such as "泰山".
        if (KATAKANA.test(name[0]!) && KATAKANA.test(before)) continue
        if (KATAKANA.test(name.at(-1)!) && KATAKANA.test(after)) continue
        if (name.length === 2 && (KANJI.test(before) || KANJI.test(after))) continue
        found.push({ ids, at })
        text = text.slice(0, at) + '\0'.repeat(name.length) + text.slice(at + name.length)
      }
    }
    return [...new Set(found.sort((a, b) => a.at - b.at).flatMap(item => item.ids))]
  }
}

type AnsweredQuestion = {
  question: { content_blocks: Block[], choices: { id: number, content_blocks: Block[] }[] }
  correctChoice: { id: number, content_blocks: Block[] }
  explanation: Block[]
}
export const MAX_HERITAGE_LINKS = 6

/** Sites to offer after an answer: the question and the correct choice first, then the explanation and other choices. */
export function heritageLinks({ question, correctChoice, explanation }: AnsweredQuestion, names: HeritageNames): HeritageLink[] {
  const idsIn = heritageMatcher(names)
  const isPassage = (block: Block) => block.variant === 'passage'
  const texts = [
    question.content_blocks.filter(block => !isPassage(block)),
    correctChoice.content_blocks, explanation,
    ...question.choices.filter(choice => choice.id !== correctChoice.id).map(choice => choice.content_blocks),
  ]
  let ids = texts.flatMap(blocks => idsIn(blockText(blocks)))
  // A passage is shared by several questions, so it is used only when nothing else names a site.
  if (!ids.length) ids = idsIn(blockText(question.content_blocks.filter(isPassage)))
  return [...new Set(ids)].slice(0, MAX_HERITAGE_LINKS).map(id => ({ id, name: names[String(id)]![0]! }))
}
