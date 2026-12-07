import { z } from 'zod'
import { getDatabase } from '../core/db.ts'
import { fail } from '../core/errors.ts'
import { editUpdateSchema, updateFormSchema, updateVersionSchema } from '../../shared/schemas/service-update.ts'

function validate<T>(schema: z.ZodType<T>, raw: unknown) {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) return fail(422, 'validation_error', '入力内容を確認してください。', z.flattenError(parsed.error).fieldErrors)
  return parsed.data
}

const orderBy = [{ published_on: 'desc' }, { id: 'desc' }] as const
function serialize<T extends { published_on: Date }>({ published_on, ...fields }: T) {
  return { ...fields, published_on: published_on.toISOString().slice(0, 10) }
}

export async function listPublishedUpdates() {
  const rows = await getDatabase().serviceUpdate.findMany({
    select: { id: true, published_on: true, content: true }, orderBy: [...orderBy],
  })
  return { data: rows.map(serialize) }
}

export async function listAdminUpdates() {
  const rows = await getDatabase().serviceUpdate.findMany({ orderBy: [...orderBy] })
  return { data: rows.map(serialize) }
}

export async function createUpdate(raw: unknown) {
  const { content, published_on } = validate(updateFormSchema, raw)
  const row = await getDatabase().serviceUpdate.create({ data: { content, published_on: new Date(published_on) } })
  return { data: serialize(row) }
}

function conflict(): never {
  return fail(409, 'update_conflict', '他の操作で変更または削除されました。最新の一覧で対象を選び直してください。')
}

export async function editUpdate(id: number, raw: unknown) {
  const { content, published_on, lock_version } = validate(editUpdateSchema, raw)
  if (id > 2147483647 || lock_version === 2147483647) return conflict()
  const result = await getDatabase().serviceUpdate.updateMany({
    where: { id, lock_version }, data: { content, published_on: new Date(published_on), lock_version: { increment: 1 } },
  })
  if (!result.count) conflict()
}

export async function removeUpdate(id: number, raw: unknown) {
  const { lock_version } = validate(updateVersionSchema, raw)
  if (id > 2147483647) return conflict()
  const result = await getDatabase().serviceUpdate.deleteMany({ where: { id, lock_version } })
  if (!result.count) conflict()
}
