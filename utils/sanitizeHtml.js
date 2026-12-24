/**
 * Server and podcast-feed descriptions are HTML written by strangers, and they
 * are shown in a WebView that can call native plugins. So nothing from the
 * source is passed through: the output is rebuilt from an allowlist of plain
 * text formatting, and the only attribute that survives is a link's address.
 */

const ALLOWED = new Set(['a', 'b', 'blockquote', 'br', 'code', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'li', 'ol', 'p', 'pre', 's', 'small', 'span', 'strong', 'sub', 'sup', 'u', 'ul'])
/** Elements whose text is code or markup, never prose. */
const DROPPED = new Set(['iframe', 'math', 'noembed', 'noframes', 'noscript', 'object', 'script', 'style', 'svg', 'template', 'textarea', 'title', 'xmp'])
const VOID = new Set(['br', 'hr'])

const escapeText = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function safeHref(href) {
  const url = (href || '').trim()
  return /^(https?:\/\/|mailto:)/i.test(url) ? url : null
}

/** Rebuild the children of a parsed, never-rendered node as safe HTML. */
export function serializeSafe(node) {
  let html = ''
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      html += escapeText(child.nodeValue)
      continue
    }
    if (child.nodeType !== 1) continue

    const tag = child.nodeName.toLowerCase()
    if (DROPPED.has(tag)) continue

    const inner = serializeSafe(child)
    if (!ALLOWED.has(tag)) html += inner
    else if (VOID.has(tag)) html += `<${tag}>`
    else if (tag === 'a') {
      const href = safeHref(child.getAttribute('href'))
      html += href ? `<a href="${escapeText(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner
    } else html += `<${tag}>${inner}</${tag}>`
  }
  return html
}

export function sanitizeHtml(html) {
  if (!html) return ''
  // DOMParser documents are inert: no scripts run and no images load.
  return serializeSafe(new DOMParser().parseFromString(String(html), 'text/html').body)
}

/** The words only, for one-line previews. */
export function htmlToText(html) {
  if (!html) return ''
  const spaced = String(html).replace(/<(br|\/p|\/li|\/div|\/h\d)\b/gi, ' <$1')
  const body = new DOMParser().parseFromString(spaced, 'text/html').body
  body.querySelectorAll('script, style').forEach((el) => el.remove())
  return body.textContent.replace(/\s+/g, ' ').trim()
}

/**
 * Turn "12:34" and "1:02:03" in safe HTML into buttons that seek there.
 * Tags are matched first and left alone, so a time inside a link's address
 * cannot break out of the attribute.
 */
export function linkTimestamps(safeHtml) {
  return safeHtml.replace(/<[^>]*>|\b\d{1,2}:\d{2}(?::\d{2})?\b/g, (match) => {
    if (match[0] === '<') return match
    const seconds = match.split(':').reduce((total, part) => total * 60 + Number(part), 0)
    return `<button type="button" class="time-marker" data-time="${seconds}">${match}</button>`
  })
}
