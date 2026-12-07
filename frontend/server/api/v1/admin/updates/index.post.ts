import { readBody, setResponseStatus } from 'h3'
import { defineApiHandler } from '../../../../core/api-handler.ts'
import { createUpdate } from '../../../../services/service-updates.ts'

export default defineApiHandler(async event => {
  const result = await createUpdate(await readBody(event))
  setResponseStatus(event, 201)
  return result
}, { authentication: 'admin' })
