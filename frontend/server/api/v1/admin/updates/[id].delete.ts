import { readBody, setResponseStatus } from 'h3'
import { defineApiHandler, routeId } from '../../../../core/api-handler.ts'
import { removeUpdate } from '../../../../services/service-updates.ts'

export default defineApiHandler(async event => {
  await removeUpdate(routeId(event), await readBody(event))
  setResponseStatus(event, 204)
  return null
}, { authentication: 'admin' })
