/** Shelves that list what has been started, from the server or from the device when offline. */
export const CONTINUE_SHELVES = ['continue-listening', 'continue-reading', 'local-books-continue', 'local-episodes-continue']

/** Names a title by the server's ids where it has any, so a download and the book it came from agree. */
export function progressKey(record) {
  return [record.libraryItemId || record.localLibraryItemId, record.episodeId || record.localEpisodeId].filter(Boolean).join('/')
}

/**
 * Whether the reader took this title out of In progress. The server keeps a flag;
 * the phone keeps where the title stood, which also covers being offline and
 * downloads the server knows nothing of. Either way listening on brings it back.
 * @param {object} record  a progress record, the server's or the device's
 * @param {Object<string, number>} removed  seconds into each removed title, by progressKey
 */
export function isRemoved(record, removed) {
  if (!record) return false
  if (record.hideFromContinueListening) return true
  const place = removed[progressKey(record)]
  return place !== undefined && Math.abs((record.currentTime || 0) - place) < 1
}

/** Whether a title is part way through and still wanted in the list. */
export function isInProgress(record, removed) {
  if (!record || record.isFinished || isRemoved(record, removed)) return false
  return record.progress > 0 || record.currentTime > 0 || record.ebookProgress > 0
}
