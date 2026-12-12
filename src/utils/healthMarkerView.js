// A null collection hides that table; an empty array shows its empty state.
export function getHealthMarkerTableItems(mode, panels, markers, mixedItems) {
  if (mode === 'panels') return { panels, markers: null };
  if (mode === 'markers') return { panels: null, markers };
  if (mode === 'grouped') {
    return {
      panels: mixedItems.filter(item => item.type === 'panel'),
      markers: mixedItems.filter(item => item.type === 'marker')
    };
  }
  return { panels: null, markers: null };
}

export function groupMarkersByPanel(markers) {
  const grouped = new Map();
  for (const marker of markers) {
    if (marker.health_marker_panel_id == null) continue;
    const id = String(marker.health_marker_panel_id);
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(marker);
  }
  return grouped;
}

export function getPanelMarkerCount(panel) {
  if (Array.isArray(panel.health_markers)) return panel.health_markers.length;
  return panel.marker_count ?? panel.status_summary?.total ?? null;
}

export function sortHealthMarkerPanels(panels, field, direction) {
  const valueFor = panel => {
    switch (field) {
      case 'panelName': return panel.panel_name || '';
      case 'testDate': {
        const time = panel.test_date ? new Date(panel.test_date).getTime() : 0;
        return Number.isNaN(time) ? 0 : time;
      }
      case 'markers': return Number(getPanelMarkerCount(panel) ?? 0);
      case 'lab': return panel.lab_name || '';
      case 'doctor': return panel.doctor_name || '';
      default: return '';
    }
  };

  return [...panels].sort((a, b) => {
    const first = valueFor(a);
    const second = valueFor(b);
    const comparison = typeof first === 'number' && typeof second === 'number'
      ? first - second
      : String(first).localeCompare(String(second), undefined, { sensitivity: 'base' });
    return direction === 'asc' ? comparison : -comparison;
  });
}