import test from 'node:test';
import assert from 'node:assert/strict';
import { getHealthMarkerTableItems, groupMarkersByPanel } from '../src/utils/healthMarkerView.js';

const panels = [{ id: 1 }];
const markers = [{ id: 2, health_marker_panel_id: 1 }, { id: 3 }];
const mixedItems = [{ type: 'panel', id: 1 }, { type: 'marker', id: 3 }];

test('panel and marker table modes use the corresponding filtered collections', () => {
  assert.deepEqual(getHealthMarkerTableItems('panels', panels, markers, mixedItems), { panels, markers: null });
  assert.deepEqual(getHealthMarkerTableItems('markers', panels, markers, mixedItems), { panels: null, markers });
});

test('grouped table mode shows panels and standalone markers from the filtered mixed view', () => {
  assert.deepEqual(getHealthMarkerTableItems('grouped', panels, markers, mixedItems), {
    panels: [mixedItems[0]],
    markers: [mixedItems[1]]
  });
  assert.deepEqual(getHealthMarkerTableItems('grouped', [], [], []), { panels: [], markers: [] });
});

test('groups associated markers by panel without including standalone markers', () => {
  const readings = [
    { id: 1, health_marker_panel_id: 7 },
    { id: 2, health_marker_panel_id: '7' },
    { id: 3, health_marker_panel_id: 8 },
    { id: 4, health_marker_panel_id: null }
  ];
  const grouped = groupMarkersByPanel(readings);
  assert.deepEqual(grouped.get('7'), readings.slice(0, 2));
  assert.deepEqual(grouped.get('8'), [readings[2]]);
  assert.equal(grouped.size, 2);
  assert.equal(groupMarkersByPanel([]).size, 0);
});