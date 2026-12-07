import { defineApiHandler } from '../../core/api-handler.ts'
import { listPublishedUpdates } from '../../services/service-updates.ts'

export default defineApiHandler(() => listPublishedUpdates(), { authentication: 'none' })
