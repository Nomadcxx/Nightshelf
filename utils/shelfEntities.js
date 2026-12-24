/**
 * The virtualised shelf keeps one slot per item in the library and fills the
 * slots a page at a time, so the list is sparse: an empty slot means "not
 * loaded yet", never "nothing there".
 */

/**
 * Take one item out, closing the gap it leaves.
 *
 * Everything after it moves up a slot, so the last loaded page is now one item
 * short and every page boundary behind it is out by one. Those pages are
 * dropped from `pagesLoaded`, which has the shelf fetch them again when they
 * are next in view.
 *
 * @returns {{entities: Array, pagesLoaded: Object}|null} null when the item is not loaded
 */
export function removeShelfEntity(entities, id, pagesLoaded, pageSize) {
  const index = entities.findIndex((entity) => entity && entity.id === id)
  if (index < 0) return null

  const remaining = entities.slice()
  remaining.splice(index, 1)

  const firstStalePage = Math.floor(index / pageSize)
  const stillLoaded = Object.fromEntries(Object.entries(pagesLoaded).filter(([page]) => Number(page) < firstStalePage))
  return { entities: remaining, pagesLoaded: stillLoaded }
}

/** How many columns of cover fit, and how wide each is, for a given shelf width. */
export function shelfColumns(shelfWidth, { edge, gap, wide = false }) {
  const available = Math.max(0, shelfWidth - edge * 2)
  let columns = 7
  if (shelfWidth < 340) columns = 2
  else if (shelfWidth < 600) columns = 3
  else if (shelfWidth < 900) columns = 5
  // Series and collection cards show several covers each, so fewer fit.
  if (wide) columns = Math.max(2, Math.floor(columns / 2) + (columns > 3 ? 1 : 0))
  return { columns, width: Math.floor((available - gap * (columns - 1)) / columns) }
}
