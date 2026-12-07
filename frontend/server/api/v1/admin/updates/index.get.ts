import { defineApiHandler } from '../../../../core/api-handler.ts'
import { listAdminUpdates } from '../../../../services/service-updates.ts'

export default defineApiHandler(() => listAdminUpdates(), { authentication: 'admin' })
