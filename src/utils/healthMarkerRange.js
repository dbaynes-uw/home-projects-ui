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