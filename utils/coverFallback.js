import { placeholderCover } from '@/utils/placeholderCover'

const SERVER_COVER = /^https?:\/\/.*\/api\/items\/([^/]+)\/cover(\?|$)/
const DEVICE_COVER = /\/_capacitor_(content|file)_\//

/** Item id -> what its placeholder says, for covers that fail after their url was handed out. */
const books = new Map()

export function rememberBook(id, book) {
  books.set(id, book)
}

/**
 * The original file behind a server cover, or null when there is none to try.
 * The server normally sends a resized copy, and answers 500 for artwork it cannot
 * resize even though the original is fine.
 */
export function originalCoverUrl(url) {
  if (!SERVER_COVER.test(url || '') || /[?&]raw=1(&|$)/.test(url)) return null
  return `${url}${url.includes('?') ? '&' : '?'}raw=1`
}

function placeholderFor(url) {
  const id = SERVER_COVER.exec(url || '')?.[1]
  return id || DEVICE_COVER.test(url || '') ? placeholderCover(books.get(id)) : null
}

/** Image errors do not bubble, so one capturing listener serves every cover in the app. */
export function installCoverFallback(root) {
  root.addEventListener(
    'error',
    (event) => {
      const image = event.target
      if (image?.tagName !== 'IMG') return
      const next = originalCoverUrl(image.src) || placeholderFor(image.src)
      if (!next) return
      // Handled here, so components need not know.
      event.stopImmediatePropagation()
      image.src = next
    },
    true
  )
}
