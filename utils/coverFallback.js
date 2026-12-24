import { CapacitorHttp } from '@capacitor/core'
import { placeholderCover } from '@/utils/placeholderCover'

const SERVER_COVER = /^https?:\/\/.*\/api\/items\/([^/]+)\/cover(\?|$)/
const DEVICE_COVER = /\/_capacitor_(content|file)_\//

/** Item id -> what its placeholder says, for covers that fail after their url was handed out. */
const books = new Map()

export function rememberBook(id, book) {
  books.set(id, book)
}

/** Originals run to several megabytes each, enough to hold up everything else on a slow line. */
const LARGEST_ORIGINAL = 300 * 1024
/** Item id -> Promise of its original's url, or null when that is too large or unknown. */
const originals = new Map()

/**
 * The original file behind a server cover, if it is small, else null. The
 * server normally sends a shrunk copy, and answers 500 for artwork it cannot
 * shrink even though the original is fine.
 */
export function smallOriginal(url) {
  const id = SERVER_COVER.exec(url || '')?.[1]
  if (!id || /[?&]raw=1(&|$)/.test(url)) return Promise.resolve(null)
  if (!originals.has(id)) {
    const original = `${url}${url.includes('?') ? '&' : '?'}raw=1`
    const asked = CapacitorHttp.request({ method: 'HEAD', url: original, connectTimeout: 15000, readTimeout: 15000 }).then(({ status, headers }) => {
      const size = Number(Object.entries(headers || {}).find(([name]) => name.toLowerCase() === 'content-length')?.[1])
      return status === 200 && size > 0 && size <= LARGEST_ORIGINAL ? original : null
    })
    originals.set(
      id,
      asked.catch(() => {
        // Not remembered: the server may simply have been unreachable.
        originals.delete(id)
        return null
      })
    )
  }
  return originals.get(id)
}

/** The everyday copy of a cover asked for at a larger size, which the server has usually made already. */
function everydaySize(url) {
  return SERVER_COVER.test(url || '') && /[?&]width=/.test(url) ? url.replace(/([?&])width=\d+&?/, '$1').replace(/[?&]$/, '') : null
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
      const failed = image.src
      const next = everydaySize(failed) || placeholderFor(failed)
      if (!next) return
      // Handled here, so components need not know.
      event.stopImmediatePropagation()
      image.src = next
      const drawn = image.src
      if (drawn.startsWith('data:')) {
        smallOriginal(failed).then((original) => {
          // The image may be showing another book by now.
          if (original && image.src === drawn) image.src = original
        })
      }
    },
    true
  )
}
