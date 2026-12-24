/**
 * Progress records keyed for lookup. An item id alone finds its first record, which
 * is what callers without an episode have always been given.
 */
export function indexMediaProgress(records, idKey = 'libraryItemId', episodeKey = 'episodeId') {
  const index = new Map()
  for (const record of records || []) {
    const id = record[idKey]
    if (!id) continue
    if (!index.has(id)) index.set(id, record)
    const episodeId = record[episodeKey]
    if (episodeId && !index.has(`${id}/${episodeId}`)) index.set(`${id}/${episodeId}`, record)
  }
  return index
}

export function findMediaProgress(index, id, episodeId = null) {
  return index.get(episodeId ? `${id}/${episodeId}` : id)
}
