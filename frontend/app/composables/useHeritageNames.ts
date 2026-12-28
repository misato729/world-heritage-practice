import { heritageNamesSchema, type HeritageNames } from '../../shared/schemas/heritage-names'

let request: Promise<HeritageNames> | undefined

/** Static file shared by the map and the answer page; fetched once, only when needed. */
export function loadHeritageNames(): Promise<HeritageNames> {
  request ??= $fetch('/data/heritage-site-names-ja.json', { baseURL: '/' })
    .then(data => heritageNamesSchema.parse(data))
    .catch((error) => { request = undefined; throw error })
  return request
}
