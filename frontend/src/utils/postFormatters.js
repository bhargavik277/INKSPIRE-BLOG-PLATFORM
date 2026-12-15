export function calculateReadingTime(content) {
  if (!content || typeof content !== 'string') {
    return '1 min read'
  }
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.ceil(wordCount / 200))
  return `${minutes} min read`
}

export function formatEditorialDate(dateValue) {
  if (!dateValue) return ''
  const parsed = new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function getPostExcerpt(post) {
  if (post?.excerpt && post.excerpt.trim()) {
    return post.excerpt.trim()
  }
  const raw = (post?.content || '').replace(/\s+/g, ' ').trim()
  if (raw.length <= 170) return raw
  return `${raw.slice(0, 167).trimEnd()}…`
}
