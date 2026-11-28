import test from 'node:test'
import assert from 'node:assert/strict'
import { getHealthMarkerNormalRange, getHealthMarkerStatusRange } from '../src/utils/healthMarkerRange.js'

test('prefers the current marker definition over stale marker range snapshots', () => {
  assert.equal(
    getHealthMarkerNormalRange(
      { normal_range_low: '4', normal_range_high: '10', unit: 'old unit' },
      { normal_range_low: '5', normal_range_high: '12', unit: 'mg/dL' }
    ),
    '5 - 12 mg/dL'
  )
})

test('falls back to the marker record when the definition has no range', () => {
  assert.equal(
    getHealthMarkerNormalRange(
      { normal_range_low: '4', normal_range_high: '10', unit: 'mg/dL' },
      { normal_range_low: '', normal_range_high: null }
    ),
    '4 - 10 mg/dL'
  )
})

test('formats one-sided ranges', () => {
  assert.equal(getHealthMarkerNormalRange({}, { normal_range_high: '10', unit: 'mg/dL' }), '≤ 10 mg/dL')
  assert.equal(getHealthMarkerNormalRange({}, { normal_range_low: '4', unit: 'mg/dL' }), '≥ 4 mg/dL')
})

test('returns a borderline status range when a marker has thresholds but no normal range', () => {
  const marker = { marker_name: 'POLYS-AUTO', marker_result: '5.0', unit: 'th/mm3' }
  const definition = {
    name: 'POLYS-AUTO',
    label: 'POLYS-AUTO',
    unit: 'th/mm3',
    normal_range_low: '',
    normal_range_high: '',
    borderline_range_low: '2.0',
    borderline_range_high: '7.5',
  }

  assert.deepEqual(getHealthMarkerStatusRange(marker, definition), {
    label: 'Borderline High range',
    range: '2 - 7.5 th/mm3',
  })
})
