<template>
  <div class="panel-index">
    <div class="table-container">
      <table class="panel-table">
        <thead>
          <tr>
            <th v-for="column in sortColumns" :key="column.field" :aria-sort="sortField === column.field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'">
              <button type="button" class="sort-button" @click="setSort(column.field)">
                {{ column.label }}
                <i :class="getSortIcon(column.field)" aria-hidden="true"></i>
              </button>
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="panel in sortedPanels" :key="panel.id">
          <tr @dblclick="$emit('view', panel)">
            <td>
              <button
                v-if="grouped"
                type="button"
                class="expand-button"
                :aria-expanded="isExpanded(panel.id)"
                :aria-label="`${isExpanded(panel.id) ? 'Collapse' : 'Expand'} markers for ${panel.panel_name || 'panel'}`"
                @click.stop="toggleExpanded(panel.id)"
                @dblclick.stop
              >
                <i :class="isExpanded(panel.id) ? 'fas fa-chevron-down' : 'fas fa-chevron-right'" aria-hidden="true"></i>
              </button>
              <button type="button" class="panel-name" @click="$emit('view', panel)">
                {{ panel.panel_name || '-' }}
              </button>
            </td>
            <td>{{ formatDate(panel.test_date) }}</td>
            <td>{{ markerCount(panel) }}</td>
            <td>{{ panel.lab_name || '-' }}</td>
            <td>{{ panel.doctor_name || '-' }}</td>
            <td>
              <div class="panel-actions">
                <button type="button" class="btn btn-sm btn-info" title="View Panel" aria-label="View panel" @click="$emit('view', panel)">
                  <i class="fas fa-eye"></i>
                </button>
                <button type="button" class="btn btn-sm btn-primary" title="Edit Panel" aria-label="Edit panel" @click="$emit('edit', panel)">
                  <i class="fas fa-edit"></i>
                </button>
                <button type="button" class="btn btn-sm btn-danger" title="Delete Panel" aria-label="Delete panel" @click="$emit('delete', panel)">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="grouped && isExpanded(panel.id)" class="marker-detail-row" @dblclick.stop>
            <td colspan="6">
              <h3 class="markers-heading">Markers in {{ panel.panel_name }}</h3>
              <HealthMarkerIndex
                :healthMarkers="markersByPanel.get(String(panel.id)) || []"
                @edit="$emit('edit-marker', $event)"
                @delete="$emit('delete-marker', $event)"
              />
            </td>
          </tr>
          </template>
        </tbody>
      </table>
    </div>
    <p v-if="panels.length === 0" class="empty-state">No panels found</p>
    <div class="table-footer">Showing {{ panels.length }} panel{{ panels.length === 1 ? '' : 's' }}</div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import HealthMarkerIndex from '@/components/health/healthMarkers/HealthMarkerIndex.vue';
import { getPanelMarkerCount, groupMarkersByPanel, sortHealthMarkerPanels } from '@/utils/healthMarkerView.js';

const props = defineProps({
  panels: { type: Array, required: true },
  grouped: { type: Boolean, default: false },
  markers: { type: Array, default: () => [] }
});

defineEmits(['view', 'edit', 'delete', 'edit-marker', 'delete-marker']);

const expandedPanels = ref(new Set());
const markersByPanel = computed(() => groupMarkersByPanel(props.markers));
const sortField = ref('testDate');
const sortDirection = ref('desc');
const sortColumns = [
  { field: 'panelName', label: 'Panel Name' },
  { field: 'testDate', label: 'Test Date' },
  { field: 'markers', label: 'Markers' },
  { field: 'lab', label: 'Lab' },
  { field: 'doctor', label: 'Doctor' }
];
const sortedPanels = computed(() => sortHealthMarkerPanels(props.panels, sortField.value, sortDirection.value));

function setSort(field) {
  if (sortField.value === field) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortField.value = field;
    sortDirection.value = field === 'testDate' ? 'desc' : 'asc';
  }
}

function getSortIcon(field) {
  if (sortField.value !== field) return 'fas fa-sort sort-icon';
  return `fas fa-sort-${sortDirection.value === 'asc' ? 'up' : 'down'} sort-icon sort-icon-active`;
}

function isExpanded(id) {
  return expandedPanels.value.has(String(id));
}

function toggleExpanded(id) {
  const key = String(id);
  if (expandedPanels.value.has(key)) expandedPanels.value.delete(key);
  else expandedPanels.value.add(key);
}

function markerCount(panel) {
  return getPanelMarkerCount(panel) ?? '-';
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? dateString : date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}
</script>

<style scoped>
@import '@/assets/styles/health/health-shared.css';

.panel-index {
  margin-bottom: 1rem;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.table-container {
  overflow-x: auto;
}

.panel-table {
  width: 100%;
  border-collapse: collapse;
}

.panel-table th {
  padding: 1rem;
  color: white;
  background: #667eea;
  text-align: left;
  font-size: 0.875rem;
  text-transform: uppercase;
  white-space: nowrap;
}

.panel-table td {
  padding: 1rem;
  border-bottom: 1px solid #e5e7eb;
  color: #374151;
}

.sort-button {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  text-transform: inherit;
  cursor: pointer;
}

.sort-button:focus-visible { outline: 2px solid white; outline-offset: 4px; }
.sort-icon { opacity: 0.5; }
.sort-icon-active { opacity: 1; }

.panel-name {
  padding: 0;
  border: 0;
  background: none;
  color: #3b82f6;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}

.panel-name:hover { text-decoration: underline; }
.expand-button {
  margin-right: 0.5rem;
  padding: 0.5rem;
  border: 0;
  border-radius: 4px;
  background: #eef2ff;
  color: #4338ca;
  cursor: pointer;
}
.expand-button:focus-visible { outline: 2px solid #4338ca; outline-offset: 2px; }
.marker-detail-row > td { padding: 1rem 1rem 1rem 2rem; background: #f9fafb; }
.markers-heading { margin: 0 0 0.75rem; color: #374151; font-size: 1rem; }
.panel-actions { display: flex; gap: 0.5rem; }
.empty-state { padding: 1.5rem; text-align: center; color: #6b7280; }
.table-footer { padding: 1rem; color: #6b7280; font-size: 0.875rem; }
</style>