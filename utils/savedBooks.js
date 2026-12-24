/**
 * The last list of books read from each library, kept on the phone so the
 * category pages open at once and work without a connection. Everything here
 * can be read again from the server, so a failure only costs that.
 */
const STORE = 'libraries'
const LAST = 'last'

function run(mode, work) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('nightshelf-books', 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE)
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const db = opening.result
      const transaction = db.transaction(STORE, mode)
      const request = work(transaction.objectStore(STORE))
      transaction.oncomplete = () => (db.close(), resolve(request.result))
      transaction.onabort = () => (db.close(), reject(transaction.error))
    }
  })
}

const quietly = (promise) =>
  promise.catch((error) => {
    console.error('[savedBooks]', error)
    return null
  })

/** @returns {Promise<{ libraryId: string, books: object[], readAt: number } | null>} the library asked for, or the last one saved */
export async function getSaved(libraryId) {
  const id = libraryId || (await quietly(run('readonly', (store) => store.get(LAST))))
  return id ? (await quietly(run('readonly', (store) => store.get(id)))) || null : null
}

export function save(saved) {
  return quietly(
    run('readwrite', (store) => {
      store.put(saved, saved.libraryId)
      return store.put(saved.libraryId, LAST)
    })
  )
}

export function clearSaved() {
  return quietly(run('readwrite', (store) => store.clear()))
}
