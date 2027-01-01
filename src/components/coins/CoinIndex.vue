<template>
  <div class="coin-table-wrap">
    <table class="coin-table">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key" :aria-sort="ariaSort(column.key)">
            <button type="button" class="sort-button" @click="sortBy(column.key)">
              {{ column.label }}
              <i :class="sortIcon(column.key)" aria-hidden="true"></i>
            </button>
          </th>
          <th class="actions-heading">Actions</th>
        </tr>
      </thead>
      <tbody v-for="group in groupedCoins" :key="group.key">
        <tr class="group-row">
          <th colspan="10" scope="rowgroup">
            <div class="group-header">
              <button type="button" class="group-toggle" :aria-expanded="expandedGroups.has(group.key)" :title="group.id != null ? 'Click to expand or collapse; double-click for collection details' : 'Click to expand or collapse'" @click="$emit('toggle-group', group.key)" @dblclick.stop="group.id != null && $emit('view-collection', group.id)">
                <i :class="expandedGroups.has(group.key) ? 'fas fa-chevron-down' : 'fas fa-chevron-right'" aria-hidden="true"></i>
                <span>{{ group.name }}</span>
                <span class="group-count">{{ group.coins.length }} {{ group.coins.length === 1 ? 'coin' : 'coins' }} · {{ formatCurrency(groupEstimatedValue(group)) }}</span>
              </button>
              <button v-if="group.id != null" type="button" class="collection-details-link" :aria-label="`View ${group.name} collection details`" @click="$emit('view-collection', group.id)">Details</button>
            </div>
          </th>
        </tr>
        <tr v-if="expandedGroups.has(group.key) && !group.coins.length"><td colspan="10" class="empty-cell">No coins in this collection yet.</td></tr>
        <template v-for="subgroup in expandedGroups.has(group.key) ? groupCoinsByYearAndMint(group.coins, sortField === 'year' ? sortDirection : 'asc') : []" :key="subgroup.key">
          <tr class="subgroup-row">
            <th colspan="10" scope="row">
              <button type="button" class="subgroup-toggle" :aria-expanded="expandedSubgroups.has(coinSubgroupKey(group.key, subgroup.key))" @click="$emit('toggle-subgroup', group.key, subgroup.key)">
                <i :class="expandedSubgroups.has(coinSubgroupKey(group.key, subgroup.key)) ? 'fas fa-chevron-down' : 'fas fa-chevron-right'" aria-hidden="true"></i>
                <span>{{ subgroup.year }} · {{ subgroup.mintMark }}</span>
                <span class="subgroup-count">{{ subgroup.coins.length }} {{ subgroup.coins.length === 1 ? 'coin' : 'coins' }}</span>
              </button>
            </th>
          </tr>
        <tr v-for="coin in expandedSubgroups.has(coinSubgroupKey(group.key, subgroup.key)) ? subgroup.coins : []" :key="coin.id">
          <td class="name-cell">
            <span class="coin-name">{{ coin.name }}</span>
            <span v-if="coin.country" class="coin-country">{{ coin.country }}</span>
          </td>
          <td>{{ coin.denomination || '—' }}</td>
          <td>{{ coin.year || '—' }}</td>
          <td>{{ coin.mint_mark || '—' }}</td>
          <td>{{ coin.grade || '—' }}</td>
          <td>{{ coin.composition || '—' }}</td>
          <td>{{ formatDate(coin.date_acquired) }}</td>
          <td class="numeric-cell">{{ formatCurrency(coin.purchase_price) }}</td>
          <td class="numeric-cell value-cell">{{ formatCurrency(coin.estimated_value) }}</td>
          <td class="actions-cell">
            <button type="button" class="action-button" :aria-label="`Edit ${coin.name}`" @click="$emit('edit', coin)">
              <i class="fas fa-pen"></i>
            </button>
            <button type="button" class="action-button action-button--delete" :aria-label="`Delete ${coin.name}`" @click="$emit('delete', coin)">
              <i class="fas fa-trash-alt"></i>
            </button>
          </td>
        </tr>
        </template>
      </tbody>
      <tbody v-if="groupedCoins.length === 0">
        <tr><td colspan="10" class="empty-cell">No coins found.</td></tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { coinSubgroupKey, groupCoinsByCollection, groupCoinsByYearAndMint } from '@/utils/coinGroups.js'

const props = defineProps({
  coins: { type: Array, default: () => [] },
  allCoins: { type: Array, default: () => [] },
  collections: { type: Array, default: () => [] },
  search: { type: String, default: '' },
  expandedGroups: { type: Set, default: () => new Set() },
  expandedSubgroups: { type: Set, default: () => new Set() },
})

defineEmits(['edit', 'delete', 'toggle-group', 'toggle-subgroup', 'view-collection'])

const columns = [
  { key: 'name', label: 'Coin' },
  { key: 'denomination', label: 'Denomination' },
  { key: 'year', label: 'Year' },
  { key: 'mint_mark', label: 'Mint mark' },
  { key: 'grade', label: 'Grade' },
  { key: 'composition', label: 'Composition' },
  { key: 'date_acquired', label: 'Acquired' },
  { key: 'purchase_price', label: 'Purchase' },
  { key: 'estimated_value', label: 'Est. value' },
]
const sortField = ref('year')
const sortDirection = ref('asc')

const sortedCoins = computed(() => [...props.coins].sort((a, b) => {
  const left = a[sortField.value]
  const right = b[sortField.value]
  let comparison = 0

  if (['year', 'purchase_price', 'estimated_value'].includes(sortField.value)) {
    comparison = (Number(left) || 0) - (Number(right) || 0)
  } else if (sortField.value === 'date_acquired') {
    comparison = (left ? new Date(left).getTime() : 0) - (right ? new Date(right).getTime() : 0)
  } else {
    comparison = String(left || '').localeCompare(String(right || ''), undefined, { sensitivity: 'base' })
  }
  return sortDirection.value === 'asc' ? comparison : -comparison
}))
const groupedCoins = computed(() => groupCoinsByCollection(sortedCoins.value, props.collections, props.search))
const allGroupedCoins = computed(() => groupCoinsByCollection(props.allCoins, props.collections))

function groupEstimatedValue(group) {
  const fullGroup = allGroupedCoins.value.find(item => item.key === group.key)
  return (fullGroup?.coins || []).reduce((total, coin) => {
    const value = Number(String(coin.estimated_value ?? '').replace(/[$,\s]/g, ''))
    return total + (Number.isFinite(value) && value >= 0 ? value : 0)
  }, 0)
}

function sortBy(field) {
  if (sortField.value === field) sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  else {
    sortField.value = field
    sortDirection.value = field === 'date_acquired' ? 'desc' : 'asc'
  }
}

function ariaSort(field) {
  if (sortField.value !== field) return 'none'
  return sortDirection.value === 'asc' ? 'ascending' : 'descending'
}

function sortIcon(field) {
  if (sortField.value !== field) return 'fas fa-sort sort-icon'
  return `fas fa-sort-${sortDirection.value === 'asc' ? 'up' : 'down'} sort-icon sort-icon--active`
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(String(value).replace(/[$,\s]/g, ''))
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
    : '—'
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat().format(date)
}
</script>

<style scoped>
.coin-table-wrap { width: 100%; overflow-x: auto; border: 1px solid #e4e9f2; border-radius: 0.9rem; background: white; box-shadow: 0 8px 24px rgba(27,39,67,.05); }
.coin-table { width: 100%; min-width: 1000px; border-collapse: collapse; text-align: left; }
.coin-table th { padding: 0.85rem 0.75rem; background: #f5f7fb; color: #53617a; font-size: 0.75rem; font-weight: 700; white-space: nowrap; }
.coin-table td { padding: 0.85rem 0.75rem; border-top: 1px solid #edf0f5; color: #35425a; font-size: 0.86rem; }
.coin-table tbody tr:hover { background: #fbfcff; }
.coin-table .group-row th { padding: 0; background: #eef2f8; color: #27344d; font-size: 0.88rem; text-align: left; }
.group-header { display: flex; align-items: center; }
.group-toggle { display: flex; flex: 1; align-items: center; gap: 0.7rem; width: 100%; padding: 0.75rem; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.collection-details-link { margin: 0 .75rem; border: 0; background: transparent; color: #3659a7; font: inherit; cursor: pointer; }
.collection-details-link:hover { text-decoration: underline; }
.group-toggle:hover { color: #3659a7; }
.group-toggle:focus-visible { outline: 2px solid #5575bb; outline-offset: -3px; }
.group-toggle i { width: 1rem; font-size: 0.75rem; }
.group-count { margin-left: auto; color: #78859a; font-size: 0.76rem; font-weight: 500; }
.coin-table .subgroup-row th { padding: 0; border-top: 1px solid #e4e9f2; background: #f9fafc; color: #53617a; font-size: 0.8rem; }
.subgroup-toggle { display: flex; align-items: center; gap: 0.65rem; width: 100%; padding: 0.65rem 0.75rem 0.65rem 2.4rem; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.subgroup-toggle:hover { color: #3659a7; background: #f1f5fb; }
.subgroup-toggle:focus-visible { outline: 2px solid #5575bb; outline-offset: -3px; }
.subgroup-toggle i { width: 1rem; font-size: 0.7rem; }
.subgroup-count { margin-left: auto; color: #78859a; font-weight: 400; }
.sort-button { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.sort-button:focus-visible, .action-button:focus-visible { outline: 2px solid #5575bb; outline-offset: 3px; }
.sort-icon { color: #9aa5b6; }
.sort-icon--active { color: #3659a7; }
.name-cell { min-width: 160px; }
.coin-name, .coin-country { display: block; }
.coin-name { color: #1d2b45; font-weight: 700; }
.coin-country { margin-top: 0.15rem; color: #8691a3; font-size: 0.74rem; }
.numeric-cell { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.value-cell { color: #176b55 !important; font-weight: 700; }
.actions-heading, .actions-cell { text-align: center; white-space: nowrap; }
.action-button { width: 2rem; height: 2rem; margin: 0 0.15rem; border: 0; border-radius: 0.45rem; background: #eef2f8; color: #3d5689; cursor: pointer; }
.action-button:hover { background: #dfe7f4; }
.action-button--delete { background: #fff1f0; color: #b42318; }
.action-button--delete:hover { background: #ffe0dd; }
.empty-cell { padding: 2rem !important; color: #758198 !important; text-align: center; }
</style>
