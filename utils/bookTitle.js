/** A title as shown on covers and rows. "(Unabridged)" on the end only pushes the name out of view. */
export function shortTitle(title) {
  return String(title || '').replace(/\s*[([]\s*unabridged\s*[)\]]\s*$/i, '') || String(title || '')
}
