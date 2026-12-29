import { defineApiHandler } from '../../core/api-handler.ts'
import { dailyQuestion } from '../../services/daily-question.ts'

export default defineApiHandler(() => dailyQuestion(), { authentication: 'none' })
