import { GRADES, gradeConfig } from '../../shared/grades.ts'

export const publicOrigin = 'https://world-heritage.misato-lab.com'
const guides = {
  '2': {
    path: '/grade2',
    heading: '日本の遺産と基礎知識から固める',
    intro: '日本の遺産は、所在地と登録年に加えて「何が評価されたのか」を一文で説明してみましょう。',
    steps: [
      '基礎知識で迷ったら、世界遺産の推薦・評価・登録を誰が担当するか、手続きの順に整理します。',
      '日本の遺産は、同じ地域にある構成資産を地図で確認し、どの遺産に含まれるかを復習します。',
      '世界の文化遺産は、宗教や建築様式が似ているものを二つ選び、地域と時代の違いを比べます。',
    ],
  },
  pre1: {
    path: '/pre1',
    heading: '似ている遺産を見分ける',
    intro: '2級で覚えた遺産を起点に、同じ交易路や宗教に関わる別の国の遺産へ知識を広げましょう。',
    steps: [
      'まず模試を解き、名前を知らなかった遺産と、別の遺産と混同したものを分けます。',
      '初めて見た遺産は、地図で近くの山脈や河川、国境を確認し、位置を手掛かりに覚えます。',
      '混同した遺産は、時代・役割・登録基準のうち、二つを区別できる特徴を一つ選んでから解き直します。',
    ],
  },
  '1': {
    path: '/grade1',
    heading: '地図と資料から判断の根拠を探す',
    intro: '世界遺産全件を視野に入れ、初見の遺産でも、地形や歴史的背景から選択肢を絞る練習をしましょう。',
    steps: [
      '地図問題では、海岸線や隣接国から地域を特定し、候補の遺産がどの辺りにあるかを考えます。',
      '文章問題では、年代・王朝・交易圏など、判断の決め手にした語を意識して解答します。',
      '解説を読んだら、正解した問題でも、最後まで迷った選択肢がなぜ当てはまらないかを説明してみます。',
    ],
  },
}

export const studyGuides = GRADES.map(({ code, label, available_exam_count }) => {
  const { exam, payments } = gradeConfig(code)
  const available = Math.min(available_exam_count ?? exam.set_count, exam.set_count)
  const free = payments.enabled ? Math.min(available, payments.free_exam_count) : available
  return { ...guides[code], code, label, free, questions: exam.questions_per_exam }
})
