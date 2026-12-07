import { readBody, setResponseStatus } from 'h3'
import { defineApiHandler, routeId } from '../../../../core/api-handler.ts'
import { editUpdate } from '../../../../services/service-updates.ts'

export default defineApiHandler(async event => {
  await editUpdate(routeId(event), await readBody(event))
  setResponseStatus(event, 204)
  return null
}, { authentication: 'admin' })
