import test from 'node:test'
import assert from 'node:assert/strict'
import { getPanelFamilyName, getPanelFamilies, getSelectedPanelIds } from '../src/utils/healthPanelFilter.js'

const panels = [
  { id: 1, panel_name: 'Complete Blood Count Panel 11-28-26' },
  { id: 2, panel_name: 'complete blood count panel (2025-11-28)' },
  { id: 3, panel_name: 'Comprehensive Metabolic Panel 12/01/2026' },
  { id: 4, panel_name: 'PSA Panel' },
  { id: 5, panel_name: 'PSA Panel 11-28-26' },
  { id: 6, panel_name: 'PSA Panel Extended 11-28-26' },
]

test('groups dated and undated panel names without partial-name matches', () => {
  assert.equal(getPanelFamilyName('Complete Blood Count Panel 11-28-26'), 'Complete Blood Count Panel')
  assert.equal(getPanelFamilyName('PSA Panel (2025-11-28)'), 'PSA Panel')
  assert.deepEqual(getPanelFamilies(panels).map(({ name, count }) => [name, count]), [
    ['Complete Blood Count Panel', 2], ['Comprehensive Metabolic Panel', 1], ['PSA Panel', 2], ['PSA Panel Extended', 1],
  ])
  assert.deepEqual([...getSelectedPanelIds(panels, 'family:psa panel')], ['4', '5'])
})

test('selects one individual panel, all panels, or none for an invalid selection', () => {
  assert.equal(getSelectedPanelIds(panels, null), null)
  assert.deepEqual([...getSelectedPanelIds(panels, 'panel:2')], ['2'])
  assert.equal(getSelectedPanelIds(panels, 'family:missing').size, 0)
})