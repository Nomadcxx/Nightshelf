import { icons } from '@/assets/icons/material-symbols'

/** The replay/forward icon with the jump's length in it, where one exists. */
export function jumpIcon(direction, seconds) {
  const name = `${direction === 'back' ? 'replay' : 'forward'}_${seconds}`
  if (icons[name]) return name
  return direction === 'back' ? 'replay' : 'forward_media'
}
