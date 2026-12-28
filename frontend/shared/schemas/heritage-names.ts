import { z } from 'zod'

/** Japanese names keyed by UNESCO id: the display name first, then other spellings and component sites. */
export const heritageNamesSchema = z.record(z.string().regex(/^[1-9]\d*$/), z.array(z.string().trim().min(2)).min(1))
export type HeritageNames = z.infer<typeof heritageNamesSchema>
