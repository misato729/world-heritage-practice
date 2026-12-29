import { readBody } from 'h3'
import { defineApiHandler } from '../../core/api-handler.ts'
import { dailyAnswer } from '../../services/daily-question.ts'

export default defineApiHandler(async event => dailyAnswer(await readBody(event)), { authentication: 'none' })
