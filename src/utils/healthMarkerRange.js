import { getResultStatus } from '../services/health-marker-constants.js'

function hasValue(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

export function getHealthMarkerNormalRange(marker = {}, definition = {}) {
  const low = hasValue(definition.normal_range_low) ? definition.normal_range_low : marker.normal_range_low
  const high = hasValue(definition.normal_range_high) ? definition.normal_range_high : marker.normal_range_high
  const unit = hasValue(definition.unit) ? definition.unit : marker.unit

  if (!hasValue(low) && !hasValue(high)) return ''
  if (!hasValue(low)) return `≤ ${high} ${unit || ''}`.trim()
  if (!hasValue(high)) return `≥ ${low} ${unit || ''}`.trim()
  return `${low} - ${high} ${unit || ''}`.trim()
}

export function getHealthMarkerStatusRange(marker = {}, definition = {}) {
  const resolvedDefinition = {
    ...marker,
    ...definition,
    name: definition.name || marker.marker_name,
    label: definition.label || marker.marker_name,
    unit: hasValue(definition.unit) ? definition.unit : marker.unit,
    normal_range_low: definition.normal_range_low ?? marker.normal_range_low,
    normal_range_high: definition.normal_range_high ?? marker.normal_range_high,
    borderline_range_low: definition.borderline_range_low ?? marker.borderline_range_low,
    borderline_range_high: definition.borderline_range_high ?? marker.borderline_range_high,
  }
  const status = getResultStatus(resolvedDefinition, marker.marker_result)
  if (!status?.range || ['normal', 'result recorded'].includes(String(status.title || '').toLowerCase())) return null
  return { label: `${status.title} range`, range: status.range }
}