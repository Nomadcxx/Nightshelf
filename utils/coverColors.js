import { Capacitor } from '@capacitor/core'
import { imageHttpDataToBlob } from '@/utils/imageHttpBlob'
import { smallOriginal } from '@/utils/coverFallback'
import { coverKeyColors } from '@/utils/coverScheme'

const SAMPLE = 40
const KEEP = 60
/** Cover url without its token -> Promise of key colours. */
const cache = new Map()

/**
 * A cross-origin cover taints a canvas unless the server allows it, so on a
 * device the bytes come through the native HTTP client instead.
 */
async function loadForCanvas(vm, url) {
  const native = Capacitor.isNativePlatform() && /^https?:/.test(url) && new URL(url).origin !== window.location.origin
  let objectUrl = null
  if (native) {
    // The server only sends WebP to a client that asks for it, and converting to JPEG can fail.
    const blob = imageHttpDataToBlob(await vm.$nativeHttp.get(url, { headers: { Accept: 'image/webp,image/*;q=0.8' }, responseType: 'blob', connectTimeout: 15000, readTimeout: 30000 }))
    if (!blob) throw new Error('cover response was not an image')
    objectUrl = URL.createObjectURL(blob)
  }
  try {
    const image = new Image()
    if (!native) image.crossOrigin = 'anonymous'
    image.src = objectUrl || url
    await image.decode()
    return image
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

async function read(vm, url) {
  const image = await loadForCanvas(vm, url).catch(async (error) => {
    const original = await smallOriginal(url)
    if (!original) throw error
    return loadForCanvas(vm, original)
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SAMPLE
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0, SAMPLE, SAMPLE)
  return coverKeyColors(context.getImageData(0, 0, SAMPLE, SAMPLE).data)
}

/** Key colours for a cover, or null when it cannot be read. Never rejects. */
export function getCoverKeyColors(vm, url) {
  if (!url) return Promise.resolve(null)
  const key = url.replace(/([?&])token=[^&]*/, '$1')
  if (!cache.has(key)) {
    if (cache.size >= KEEP) cache.delete(cache.keys().next().value)
    cache.set(
      key,
      read(vm, url).catch((error) => {
        console.error('[coverColors] Could not read cover', error?.message || error)
        // Not remembered: the server may simply have been unreachable.
        cache.delete(key)
        return null
      })
    )
  }
  return cache.get(key)
}
