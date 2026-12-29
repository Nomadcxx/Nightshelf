import { UNSORTED, getCategory, summarize } from '@/utils/categories'

/**
 * A category as a library filter. The server can only filter by one exact genre,
 * so these are answered on the phone, from every book and all its spellings.
 */
const PREFIX = 'category.'

export const categoryFilter = (id) => `${PREFIX}${id}`

/** The category id in a filter, or null when the server can answer it. */
export const categoryOfFilter = (filterBy) => (filterBy?.startsWith(PREFIX) ? filterBy.slice(PREFIX.length) : null)

function genreOfFilter(filterBy) {
  if (!filterBy?.startsWith('genres.')) return null
  try {
    return decodeURIComponent(filterBy.slice('genres.'.length)).trim() || null
  } catch (_) {
    return null
  }
}

/** One chip per category with books in it, fullest first. A genre picked in the filter list leads, so it can be seen and left. */
export function categoryChips(entries, filterBy = 'all') {
  const chips = summarize(entries, 0)
    .filter(({ id }) => id !== UNSORTED)
    .map(({ id }) => ({ value: categoryFilter(id), label: getCategory(id).name }))
  const active = getCategory(categoryOfFilter(filterBy))
  if (active && !chips.some(({ value }) => value === filterBy)) chips.unshift({ value: filterBy, label: active.name })
  const genre = genreOfFilter(filterBy)
  return genre ? [{ value: filterBy, label: genre }, ...chips] : chips
}

const text = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
const meta = (item) => item.media?.metadata || {}
const title = (item, ignorePrefix) => (ignorePrefix && meta(item).titleIgnorePrefix) || meta(item).title || ''

/** What each of the library's sort choices reads from a book and its progress. */
const SORT_BY = {
  'media.metadata.title': (item, progress, ignorePrefix) => title(item, ignorePrefix),
  'media.metadata.authorName': (item) => meta(item).authorName,
  'media.metadata.authorNameLF': (item) => meta(item).authorNameLF,
  'media.metadata.publishedYear': (item) => Number(meta(item).publishedYear) || null,
  'media.duration': (item) => item.media?.duration,
  addedAt: (item) => item.addedAt,
  size: (item) => item.size,
  birthtimeMs: (item) => item.birthtimeMs,
  mtimeMs: (item) => item.mtimeMs,
  progress: (item, progress) => progress?.lastUpdate,
  'progress.createdAt': (item, progress) => progress?.startedAt,
  'progress.finishedAt': (item, progress) => progress?.finishedAt,
  random: () => Math.random()
}

/**
 * The books of a category in the order the library is sorted by. Books without
 * the value sorted on come last, and equal ones go by title.
 */
export function booksInCategory(entries, categoryId, { orderBy = null, orderDesc = false, ignorePrefix = false, progressOf = () => null } = {}) {
  const books = entries.filter(({ categories }) => categories.includes(categoryId)).map(({ item }) => item)
  const read = SORT_BY[orderBy]
  if (!read) return books
  const direction = orderDesc ? -1 : 1
  return books
    .map((item) => ({ item, value: read(item, progressOf(item), ignorePrefix), title: title(item, ignorePrefix) }))
    .sort((a, b) => {
      const isBlank = (value) => value === null || value === undefined || value === ''
      if (isBlank(a.value) || isBlank(b.value)) return isBlank(a.value) - isBlank(b.value) || text(a.title, b.title)
      const order = typeof a.value === 'string' ? text(a.value, b.value) : a.value - b.value
      return order * direction || text(a.title, b.title)
    })
    .map(({ item }) => item)
}
