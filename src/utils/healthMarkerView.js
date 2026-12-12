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