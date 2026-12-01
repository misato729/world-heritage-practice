import type { Block } from './schemas/content.ts'

/**
 * An image's credit and source URL can name the depicted site (file titles, photographers, page URLs),
 * so learner APIs withhold them until the question is answered and then return them separately.
 */
export type ImageAttribution = { block_index: number, src: string, credit: string, source_url: string }

const withheldKeys = new Set(['credit', 'source_url'])

export const concealImageAttributions = (blocks: Block[]): Block[] => blocks.map(block => block.type === 'image'
  ? Object.fromEntries(Object.entries(block).filter(([key]) => !withheldKeys.has(key))) as Block
  : block)

export const imageAttributions = (blocks: Block[]): ImageAttribution[] => blocks.flatMap((block, index) => block.type === 'image'
  ? [{ block_index: index, src: block.src ?? '', credit: block.credit ?? '', source_url: block.source_url ?? '' }]
  : [])

/** Restores only attributions whose position and image still match the displayed block. */
export const revealImageAttributions = (blocks: Block[], attributions: ImageAttribution[] | null | undefined): Block[] => {
  if (!attributions?.length) return blocks
  return blocks.map((block, index) => {
    const found = block.type === 'image' ? attributions.find(item => item.block_index === index && item.src === block.src) : undefined
    return found ? { ...block, credit: found.credit, source_url: found.source_url } : block
  })
}
