/** "5 h 40 min", "12 min", "45 sec". For how long something is or how much is left. */
export function prettyDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  if (total < 60) return `${total} sec`
  const minutes = Math.round(total / 60)
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`
}

/** The chapter playing at a time, with its place in the list, or null. */
export function chapterAt(chapters, time) {
  if (!chapters?.length) return null
  // Native times are cut to two decimals, so the edges are compared the same way.
  const cut = (value) => Number(Number(value).toFixed(2))
  const index = chapters.findIndex((chapter) => cut(chapter.start) <= time && cut(chapter.end) > time)
  return index < 0 ? null : { ...chapters[index], index }
}
