import {
  ANONYMOUS_OWNER, clearTally, parseTally, recordTally, summarizeTally, tallyForOwner, type PracticeSummary, type PracticeTally,
} from '~/utils/practiceTally'
import type { PracticePosition } from '~/utils/practiceSequence'

const STORAGE_KEY = 'heritage-practice-tally'

export function usePracticeTally(grade: string) {
  const { user, authResolved } = useAuth()

  const read = (): PracticeTally => {
    let stored: PracticeTally | null = null
    try { stored = parseTally(sessionStorage.getItem(STORAGE_KEY)) }
    catch { /* Storage can be blocked; the screen then omits the score. */ }
    // Until the session is confirmed, nobody has been shown to have changed.
    const owner = !authResolved.value && stored ? stored.owner : user.value ? `user-${user.value.id}` : ANONYMOUS_OWNER
    return tallyForOwner(stored, owner)
  }
  const ready = ref(false)
  const revision = ref(0)
  onMounted(() => { ready.value = true })
  const write = (tally: PracticeTally) => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tally)); revision.value++ }
    catch { /* See read(). */ }
  }

  return {
    preview: (positions: readonly PracticePosition[]) => {
      if (!ready.value || !authResolved.value) return null
      // Recompute after writes in this tab. Reading never ends the attempt.
      void revision.value
      return summarizeTally(read(), grade, positions, [])
    },
    record: (position: PracticePosition, result: { correct: boolean, category: string }) => {
      write(recordTally(read(), grade, position, result))
    },
    /** Returns the result and forgets it, so the next attempt starts fresh. */
    finish: (positions: readonly PracticePosition[]): PracticeSummary => {
      const tally = read()
      write(clearTally(tally, grade, positions))
      return summarizeTally(tally, grade, positions, MAJOR_CATEGORIES.map(category => category.value))
    },
  }
}
