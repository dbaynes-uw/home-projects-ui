function clockMinutes(time) {
  const match = /^(\d{2}):(\d{2})$/.exec(time || '')
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null
}

export function durationMinutes(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null
  const text = String(value ?? '').trim()
  if (/^\d+$/.test(text)) return Number(text)
  const match = /^(?:(\d+)h)?\s*(?:(\d+)m)?$/.exec(text)
  if (!match || (!match[1] && !match[2])) return null
  return Number(match[1] || 0) * 60 + Number(match[2] || 0)
}

export function formatSleepMinutes(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return [hours ? `${hours}h` : '', remainder || !hours ? `${remainder}m` : ''].filter(Boolean).join(' ')
}

export function calculateSleepEntry({ actualBedtime, wakeTime, awakeMinutes, interruptions }) {
  const bed = clockMinutes(actualBedtime)
  const wake = clockMinutes(wakeTime)
  if (bed === null || wake === null) return { error: 'Enter a valid bed time and wake up time.' }
  if (bed === wake) return { error: 'Bed time and wake up time must be different.' }
  if (awakeMinutes === '' || awakeMinutes == null || !Number.isInteger(Number(awakeMinutes)) || Number(awakeMinutes) < 0) {
    return { error: 'Enter a non-negative whole number of minutes not sleeping.' }
  }
  if (interruptions === '' || interruptions == null || !Number.isInteger(Number(interruptions)) || Number(interruptions) < 0) {
    return { error: 'Enter a non-negative whole number of get up interruptions.' }
  }

  const timeInBed = (wake - bed + 1440) % 1440
  const awake = Number(awakeMinutes)
  if (awake > timeInBed) return { error: 'Time not sleeping cannot exceed time in bed.' }
  const timeAsleep = timeInBed - awake
  let rating = 'Insufficient'
  let explanation = 'Time asleep is outside the 7 to 9 hour range.'
  if (Number(interruptions) > 3) {
    explanation = 'Too Many Get Up Interruptions'
  } else if (timeAsleep >= 480 && timeAsleep <= 540) {
    rating = 'Excellent'
    explanation = '8 to 9 hours asleep with 0–3 get up interruptions.'
  } else if (timeAsleep >= 420 && timeAsleep < 480) {
    rating = 'Good'
    explanation = '7 to under 8 hours asleep with 0–3 get up interruptions.'
  }
  return { timeInBed, timeAsleep, awake, rating, explanation }
}
