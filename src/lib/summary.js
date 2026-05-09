/**
 * Returns the first sentence of text (ends at . ! or ? before whitespace or end).
 */
export function extractFirstSentence(text) {
  const trimmed = text.trim()
  if (!trimmed) return ''
  const match = trimmed.match(/^[\s\S]*?[.!?](?=\s|$)/)
  if (match) return match[0].trim()
  return trimmed
}
