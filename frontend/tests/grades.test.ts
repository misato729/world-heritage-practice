import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GRADES, parseGrade, gradeConfig } from '../shared/grades.ts'
import { EXAM_CONFIG, parseExamConfig } from '../shared/examConfig.ts'
import { questionInputSchema } from '../shared/schemas/content.ts'
import { createPracticeSelectionSchema } from '../shared/schemas/practice.ts'
import { createExamCatalog } from '../app/utils/examCatalog.ts'
import { createTestQuestion } from '../test-support/question-fixture.ts'
import { gradeScope } from '../server/core/grade.ts'
import { seedContent, importContent, parseExamNumbers } from '../server/operations/content.ts'
test('grade selection defaults legacy URLs to 2 and validates the configured catalog',()=>{
 assert.deepEqual(GRADES.map(g=>g.code),['2','pre1','1'])
 assert.equal(parseGrade(undefined),'2')
 assert.equal(gradeConfig('1').exam.questions_per_exam,90)
 assert.equal(gradeConfig('pre1').exam.questions_per_exam,60)
 assert.throws(()=>parseGrade('3'))
})
test('other grades never automatically seed or import the bundled grade 2 material',async()=>{
 for(const grade of ['1','pre1'] as const) await gradeScope.run(grade,async()=>{
  assert.deepEqual(await seedContent({mode:'development',db:{} as any}),{status:'skipped'})
  await assert.rejects(()=>importContent(),/INPUT/)
 })
})

test('grade palettes and free boundaries share one configuration and validate bounds', () => {
 for (const [grade, free, color] of [['2',3,'#087ca6'],['pre1',2,'#86438f'],['1',1,'#34363a']] as const) {
  const config = gradeConfig(grade)
  assert.equal(config.payments.free_exam_count, free)
  assert.equal(config.site.primary_color, color)
 }
})

test('a grade may raise its own highest mock number without changing the other grades', () => {
 for (const [grade, max] of [['2',20],['pre1',20],['1',25]] as const) {
  const config = gradeConfig(grade)
  assert.equal(config.exam.set_count, max)
  assert.equal(createExamCatalog(config).length, max)
  const question = (exam_number: number) => questionInputSchema(config).safeParse({ ...createTestQuestion(config), exam_number }).success
  assert.deepEqual([question(max), question(max + 1)], [true, false])
  const selection = (exam_number: number) => createPracticeSelectionSchema(config).safeParse({ exam_numbers: [exam_number], major_categories: [config.categories.major[0]!.value] }).success
  assert.deepEqual([selection(max), selection(max + 1)], [true, false])
  gradeScope.run(grade, () => {
   assert.deepEqual(parseExamNumbers(`${max - 1}-${max}`), [max - 1, max])
   assert.throws(() => parseExamNumbers(`${max}-${max + 1}`), new RegExp(`1〜${max}の範囲`))
  })
 }
 const common = structuredClone(EXAM_CONFIG)
 for (const grade of common.grades) delete grade.set_count
 assert.deepEqual(parseExamConfig(common).grades.map(g => gradeConfig(g.code, common).exam.set_count), [20, 20, 20])
 const free = structuredClone(EXAM_CONFIG); free.grades[2]!.free_exam_count = 25
 assert.equal(parseExamConfig(free).grades[2]!.free_exam_count, 25)
 free.grades[2]!.free_exam_count = 26
 assert.throws(() => parseExamConfig(free), /free_exam_count/)
 for (const value of [0, 1.5, -1]) {
  const invalid = structuredClone(EXAM_CONFIG); invalid.grades[2]!.set_count = value
  assert.throws(() => parseExamConfig(invalid), /set_count/)
 }
})
