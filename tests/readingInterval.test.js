import test from 'node:test'
import assert from 'node:assert/strict'
import { formatReadingInterval } from '../src/utils/readingInterval.js'

test('formats complete calendar months and remaining days', () => {
  assert.equal(formatReadingInterval('2025-01-15', '2025-03-20'), '2 months, 5 days')
  assert.equal(formatReadingInterval('2025-12-31', '2026-01-01'), '0 months, 1 day')
  assert.equal(formatReadingInterval('2025-01-01', '2025-01-01'), '0 months, 0 days')
  assert.equal(formatReadingInterval('2024-02-29', '2025-02-28'), '1 year, 0 months, 0 days')
  assert.equal(formatReadingInterval('2023-01-15', '2025-04-20'), '2 years, 3 months, 5 days')
})

test('handles end of month and timestamp inputs', () => {
  assert.equal(formatReadingInterval('2024-01-31', '2024-02-29'), '1 month, 0 days')
  assert.equal(formatReadingInterval('2025-01-31', '2025-03-01'), '1 month, 1 day')
  assert.equal(formatReadingInterval('2025-01-01T10:00:00Z', '2025-02-02T10:00:00Z'), '1 month, 1 day')
})

test('returns no interval for invalid or reversed dates', () => {
  assert.equal(formatReadingInterval('2025-02-30', '2025-03-01'), null)
  assert.equal(formatReadingInterval(null, '2025-03-01'), null)
  assert.equal(formatReadingInterval('2025-04-01', '2025-03-01'), null)
})