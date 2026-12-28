import { z } from 'zod'

export const HERITAGE_CATEGORIES = ['cultural', 'natural', 'mixed'] as const
export type HeritageCategory = typeof HERITAGE_CATEGORIES[number]
export const HERITAGE_CATEGORY_LABELS: Record<HeritageCategory, string> = {
  cultural: '文化遺産', natural: '自然遺産', mixed: '複合遺産',
}

const text = z.string().trim().min(1)

export const heritageSiteSchema = z.object({
  id: z.int().positive(),
  name_en: text,
  name_ja: text.optional(),
  category: z.enum(HERITAGE_CATEGORIES),
  year: z.int().min(1978).max(2100),
  danger: z.boolean(),
  transboundary: z.boolean(),
  iso_codes: z.array(z.string().regex(/^[a-z]{2}$/)),
  states_en: z.array(text),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
})

export const heritageSiteDataSchema = z.object({
  source: z.object({
    title: text,
    publisher: text,
    url: z.url(),
    license: text,
    license_url: z.url(),
    retrieved_on: z.iso.date(),
  }),
  sites: z.array(heritageSiteSchema).min(1),
}).refine(data => new Set(data.sites.map(site => site.id)).size === data.sites.length, { message: 'sites.id must be unique' })

export type HeritageSite = z.infer<typeof heritageSiteSchema>
export type HeritageSiteData = z.infer<typeof heritageSiteDataSchema>

const list = (value: unknown): string[] => (
  Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : []
).map(item => String(item).trim()).filter(Boolean)
const flag = (value: unknown) => value === true || value === 1 || /^(?:1|true|yes|y)$/i.test(String(value ?? '').trim())
const plain = (value: unknown) => String(value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()

/**
 * Convert one record of UNESCO's "World Heritage List" open dataset (whc001).
 * Returns null for records without a usable point; the caller reports the count.
 */
export function convertUnescoRecord(record: Record<string, unknown>, namesJa: Record<string, string> = {}): HeritageSite | null {
  const point = record.geo_point_2d as { lat?: unknown, lon?: unknown } | null | undefined
  const lat = Number(point?.lat)
  const lng = Number(point?.lon)
  if (!point || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  const id = Number(record.id_no)
  const nameJa = namesJa[String(id)]?.trim()
  return heritageSiteSchema.parse({
    id,
    name_en: plain(record.name_en),
    ...(nameJa ? { name_ja: nameJa } : {}),
    category: String(record.category ?? '').trim().toLowerCase(),
    year: Number(String(record.date_inscribed ?? '').slice(0, 4)),
    danger: flag(record.danger),
    transboundary: flag(record.transboundary),
    iso_codes: list(record.iso_codes).map(code => code.toLowerCase()).filter(code => /^[a-z]{2}$/.test(code)),
    states_en: list(record.states_names),
    lat: Math.round(lat * 1e5) / 1e5,
    lng: Math.round(lng * 1e5) / 1e5,
  })
}
