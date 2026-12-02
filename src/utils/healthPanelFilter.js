// Strip only a date separated from the panel name; preserve the rest of the name.
export function getPanelFamilyName(name) {
  return String(name ?? '').trim()
    .replace(/\s+\(?\d{1,2}[/-]\d{1,2}[/-](?:\d{4}|\d{2})\)?\s*$/i, '')
    .replace(/\s+\(?\d{4}[/-]\d{1,2}[/-]\d{1,2}\)?\s*$/i, '')
    .trim()
}

export function getPanelFamilyKey(name) {
  return getPanelFamilyName(name).toLowerCase().replace(/\s+/g, ' ')
}

export function getPanelFamilies(panels) {
  const families = new Map()
  for (const panel of panels) {
    const name = getPanelFamilyName(panel.panel_name)
    const key = getPanelFamilyKey(panel.panel_name)
    if (!key) continue
    if (!families.has(key)) families.set(key, { key, name, count: 0 })
    families.get(key).count++
  }
  return [...families.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

export function getSelectedPanelIds(panels, selection) {
  if (!selection) return null
  if (selection.startsWith('family:')) {
    const key = selection.slice('family:'.length)
    return new Set(panels.filter(panel => getPanelFamilyKey(panel.panel_name) === key).map(panel => String(panel.id)))
  }
  if (selection.startsWith('panel:')) return new Set([selection.slice('panel:'.length)])
  return new Set()
}