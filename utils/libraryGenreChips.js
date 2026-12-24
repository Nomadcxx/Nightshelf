function safeDecode(value) {
  try {
    return decodeURIComponent(value)
  } catch (_) {
    return value
  }
}

export function getActiveGenre(activeFilter) {
  if (!activeFilter || !activeFilter.startsWith('genres.')) return null
  return safeDecode(activeFilter.slice('genres.'.length)).trim() || null
}

export function selectQuickGenres(genres, activeFilter = 'all', limit = 12, counts = null) {
  const uniqueGenres = []
  const seen = new Set()

  for (const value of Array.isArray(genres) ? genres : []) {
    const genre = String(value || '').trim()
    const key = genre.toLocaleLowerCase()
    // Everything here is one, so it filters nothing.
    if (!genre || seen.has(key) || /^audio ?books?$/.test(key)) continue
    seen.add(key)
    uniqueGenres.push(genre)
  }

  if (counts) uniqueGenres.sort((a, b) => (counts[b] || 0) - (counts[a] || 0))

  const activeGenre = getActiveGenre(activeFilter)
  const selected = []
  if (activeGenre) selected.push(activeGenre)

  const remaining = uniqueGenres.filter((genre) => genre.toLocaleLowerCase() !== activeGenre?.toLocaleLowerCase())
  const concise = remaining.filter((genre) => genre.length <= 32 && !/[,;]/.test(genre))
  const compound = remaining.filter((genre) => !concise.includes(genre))

  return [...selected, ...concise, ...compound].slice(0, Math.max(0, limit))
}
