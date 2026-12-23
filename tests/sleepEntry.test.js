import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateSleepEntry, durationMinutes, formatSleepMinutes } from '../src/utils/sleepEntry.js'

const calculate = (wakeTime, awakeMinutes = 0, interruptions = 0) => calculateSleepEntry({
  actualBedtime: '22:00', wakeTime, awakeMinutes, interruptions,
})

test('calculates overnight time in bed and subtracts time not sleeping', () => {
  const result = calculate('06:30', 30, 2)
  assert.equal(result.timeInBed, 510)
  assert.equal(result.timeAsleep, 480)
  assert.equal(result.rating, 'Excellent')
  assert.equal(formatSleepMinutes(result.timeAsleep), '8h')
})

test('scores Good for seven through under eight hours and Excellent through nine', () => {
  assert.equal(calculate('04:59').rating, 'Insufficient')
  assert.equal(calculate('05:00').rating, 'Good')
  assert.equal(calculate('05:59', 0, 3).rating, 'Good')
  assert.equal(calculate('06:00', 0, 3).rating, 'Excellent')
  assert.equal(calculate('07:00').rating, 'Excellent')
  assert.equal(calculate('07:01').rating, 'Insufficient')
})

test('too many interruptions are insufficient regardless of sleep duration', () => {
  const result = calculate('06:00', 0, 4)
  assert.equal(result.rating, 'Insufficient')
  assert.equal(result.explanation, 'Too Many Get Up Interruptions')
})

test('validates missing, equal and invalid times and impossible awake durations', () => {
  assert.ok(calculate('').error)
  assert.ok(calculate('22:00').error)
  assert.ok(calculate('25:00').error)
  assert.ok(calculate('06:00', 481).error)
  assert.ok(calculate('06:00', -1).error)
  assert.ok(calculate('06:00', 0, '').error)
  assert.ok(calculate('06:00', 0, 1.5).error)
})

test('reads legacy duration strings and handles same-day sleep', () => {
  assert.equal(durationMinutes('1h 30m'), 90)
  assert.equal(durationMinutes('45m'), 45)
  assert.equal(durationMinutes(null), null)
  assert.equal(calculateSleepEntry({ actualBedtime: '09:00', wakeTime: '17:00', awakeMinutes: 0, interruptions: 0 }).timeInBed, 480)
})
