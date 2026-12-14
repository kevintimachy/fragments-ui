// The fragment types the API supports, and the formats each one can be
// returned as (see the spec's "Valid Fragment Conversions" table).
// The original type is listed first.
const IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
]

const imageFormats = (type) => [
  type,
  ...IMAGE_TYPES.filter((other) => other !== type),
]

export const FORMATS = {
  'text/plain': ['text/plain'],
  'text/markdown': ['text/markdown', 'text/html', 'text/plain'],
  'text/html': ['text/html', 'text/plain'],
  'text/csv': ['text/csv', 'text/plain', 'application/json'],
  'application/json': ['application/json', 'application/yaml', 'text/plain'],
  'application/yaml': ['application/yaml', 'text/plain'],
  ...Object.fromEntries(IMAGE_TYPES.map((type) => [type, imageFormats(type)])),
}

export const FRAGMENT_TYPES = Object.keys(FORMATS)

// "text/markdown; charset=utf-8" -> "text/markdown"
export const mimeType = (type) => type.split(';')[0].trim()

export const isImageType = (type) => mimeType(type).startsWith('image/')

/** Returns an error message if text isn't valid for the type, or '' if it is. */
export function validateText(text, type) {
  if (mimeType(type) !== 'application/json') return ''
  try {
    JSON.parse(text)
    return ''
  } catch (err) {
    return `Invalid JSON: ${err.message}`
  }
}
