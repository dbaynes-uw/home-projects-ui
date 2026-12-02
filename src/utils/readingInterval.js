function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(String(value ?? ''))
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return date
}

// Whole calendar months are counted from the earlier date; month-end dates are clamped.
export function formatReadingInterval(previousDate, currentDate) {
  const previous = parseDate(previousDate)
  const current = parseDate(currentDate)
  if (!previous || !current || current < previous) return null

  let months = (current.getUTCFullYear() - previous.getUTCFullYear()) * 12 + current.getUTCMonth() - previous.getUTCMonth()
  const addMonths = (count) => {
    const first = new Date(Date.UTC(previous.getUTCFullYear(), previous.getUTCMonth() + count, 1))
    const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
    first.setUTCDate(Math.min(previous.getUTCDate(), lastDay))
    return first
  }
  if (addMonths(months) > current) months--
  const days = Math.round((current - addMonths(months)) / 86400000)
  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  const parts = []
  if (years) parts.push(`${years} year${years === 1 ? '' : 's'}`)
  parts.push(`${remainingMonths} month${remainingMonths === 1 ? '' : 's'}`)
  parts.push(`${days} day${days === 1 ? '' : 's'}`)
  return parts.join(', ')
}