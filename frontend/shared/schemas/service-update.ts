import { z } from 'zod'

export const updateFormSchema = z.object({
  published_on: z.iso.date('日付を正しく入力してください。').refine(date => date >= '0001-01-01', '日付を正しく入力してください。'),
  content: z.string().trim().min(1, '内容を入力してください。')
    .refine(value => !value.includes('\0') && [...value].length <= 2000, '内容は有効な文字で2000文字以内にしてください。'),
})
export const updateVersionSchema = z.object({ lock_version: z.int32().nonnegative() })
export const editUpdateSchema = updateFormSchema.extend(updateVersionSchema.shape)

export type PublishedUpdate = z.infer<typeof updateFormSchema> & { id: number }
export type AdminUpdate = PublishedUpdate & z.infer<typeof updateVersionSchema>
