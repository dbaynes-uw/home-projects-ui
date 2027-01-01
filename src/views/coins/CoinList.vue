<template>
  <main class="coin-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">COLLECTOR'S CABINET</p>
        <h1><i class="fas fa-coins" aria-hidden="true"></i> Coin Collection</h1>
        <p class="page-subtitle">Keep your collection, costs, and estimated values together.</p>
      </div>
      <div class="heading-actions">
        <div class="view-toggle" role="group" aria-label="Collection layout">
          <button type="button" :class="['view-toggle__button', { active: currentView === 'cards' }]" :aria-pressed="currentView === 'cards'" @click="currentView = 'cards'">
            <i class="fas fa-th-large" aria-hidden="true"></i> Cards
          </button>
          <button type="button" :class="['view-toggle__button', { active: currentView === 'table' }]" :aria-pressed="currentView === 'table'" @click="currentView = 'table'">
            <i class="fas fa-table" aria-hidden="true"></i> Table
          </button>
        </div>
        <BaseButton variant="secondary" @click="manageCollections()">Collections</BaseButton>
        <BaseButton variant="primary" icon="plus" @click="router.push({ name: 'CoinCreate' })">Add a coin</BaseButton>
      </div>
    </header>

    <section class="collection-summary" aria-label="Collection summary">
      <div class="summary-item"><span class="summary-icon"><i class="fas fa-coins"></i></span><div><strong>{{ coins.length }}</strong><span>Coins collected</span></div></div>
      <div class="summary-item"><span class="summary-icon summary-icon--green"><i class="fas fa-chart-line"></i></span><div><strong>{{ formatCurrency(coinStore.totalEstimatedValue) }}</strong><span>Estimated collection value</span></div></div>
    </section>

    <section class="collection-tools" aria-label="Search collection">
      <label class="search-box">
        <i class="fas fa-search" aria-hidden="true"></i>
        <input v-model="searchText" type="search" placeholder="Search name, country, year, grade…" aria-label="Search coins">
      </label>
      <span class="result-count">{{ filteredCoins.length }} {{ filteredCoins.length === 1 ? 'coin' : 'coins' }}</span>
    </section>

    <div v-if="isLoading" class="state-panel" role="status"><span class="spinner"></span><p>Loading your collection…</p></div>
    <div v-else-if="loadError" class="state-panel state-panel--error" role="alert">
      <i class="fas fa-triangle-exclamation"></i><p>{{ loadError }}</p>
      <BaseButton variant="secondary" @click="loadCoins">Try again</BaseButton>
    </div>
    <div v-else-if="collectionGroups.length && currentView === 'cards'" class="coin-grid">
      <section v-for="group in collectionGroups" :key="group.key" class="coin-group">
        <header class="coin-group__header">
          <h2>
            <button type="button" class="coin-group__toggle" :aria-expanded="expandedGroups.has(group.key)" :title="group.id != null ? 'Click to expand or collapse; double-click for collection details' : 'Click to expand or collapse'" @click="toggleGroup(group.key)" @dblclick.stop="group.id != null && manageCollections(group.id)">
              <i :class="expandedGroups.has(group.key) ? 'fas fa-chevron-down' : 'fas fa-chevron-right'" aria-hidden="true"></i>
              <span>{{ group.name }}</span>
              <span class="coin-group__count">{{ group.coins.length }} {{ group.coins.length === 1 ? 'coin' : 'coins' }} · {{ formatCurrency(groupEstimatedValue(group)) }}</span>
            </button>
          </h2>
          <button v-if="group.id != null" type="button" class="collection-details-link" :aria-label="`View ${group.name} collection details`" @click="manageCollections(group.id)">Details</button>
        </header>
        <div v-if="expandedGroups.has(group.key)" class="coin-subgroups">
          <p v-if="!group.coins.length" class="empty-group">No coins in this collection yet.</p>
          <section v-for="subgroup in groupCoinsByYearAndMint(group.coins)" :key="subgroup.key" class="coin-subgroup">
            <h3 class="coin-subgroup__heading">
              <button type="button" class="coin-subgroup__toggle" :aria-expanded="isSubgroupExpanded(group.key, subgroup.key)" @click="toggleSubgroup(group.key, subgroup.key)">
                <i :class="isSubgroupExpanded(group.key, subgroup.key) ? 'fas fa-chevron-down' : 'fas fa-chevron-right'" aria-hidden="true"></i>
                <span>{{ subgroup.year }} · {{ subgroup.mintMark }}</span>
                <span class="coin-subgroup__count">{{ subgroup.coins.length }} {{ subgroup.coins.length === 1 ? 'coin' : 'coins' }}</span>
              </button>
            </h3>
            <div v-if="isSubgroupExpanded(group.key, subgroup.key)" class="coin-group__grid">
              <CoinCard v-for="coin in subgroup.coins" :key="coin.id" :coin="coin" @edit="editCoin" @delete="confirmDelete" />
            </div>
          </section>
        </div>
      </section>
    </div>
    <CoinIndex v-else-if="collectionGroups.length" :coins="filteredCoins" :all-coins="coins" :collections="collectionStore.collections" :search="searchText" :expanded-groups="expandedGroups" :expanded-subgroups="expandedSubgroups" @view-collection="manageCollections" @toggle-group="toggleGroup" @toggle-subgroup="toggleSubgroup" @edit="editCoin" @delete="confirmDelete" />
    <div v-else class="state-panel empty-state">
      <span class="empty-medallion"><i class="fas fa-coins"></i></span>
      <h2>{{ searchText ? 'No matching coins' : 'Your collection starts here' }}</h2>
      <p>{{ searchText ? 'Try another name, country, year, or grade.' : 'Add your first coin to start tracking your collection.' }}</p>
      <BaseButton v-if="!searchText" variant="primary" icon="plus" @click="router.push({ name: 'CoinCreate' })">Add your first coin</BaseButton>
    </div>

    <ConfirmDialogue ref="confirmDialogue" />
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import ConfirmDialogue from '@/components/ConfirmDialogue.vue'
import CoinCard from '@/components/coins/CoinCard.vue'
import CoinIndex from '@/components/coins/CoinIndex.vue'
import { useCoinStore } from '@/stores/coins/CoinStore.js'
import { useCoinCollectionStore } from '@/stores/coins/CoinCollectionStore.js'
import { coinSubgroupKey, groupCoinsByCollection, groupCoinsByYearAndMint, toggleCoinGroup } from '@/utils/coinGroups.js'

const router = useRouter()
const route = useRoute()
const coinStore = useCoinStore()
const collectionStore = useCoinCollectionStore()
const confirmDialogue = ref(null)
const searchText = ref('')
const loadError = ref('')
const currentView = ref(route.query.view === 'table' ? 'table' : 'cards')
const expandedGroups = ref(new Set())
const expandedSubgroups = ref(new Set())
const coins = computed(() => coinStore.allCoins)
const isLoading = computed(() => coinStore.isLoading || collectionStore.loading)
const filteredCoins = computed(() => {
  const query = searchText.value.trim().toLocaleLowerCase()
  if (!query) return coins.value
  return coins.value.filter(coin => [
    coin.name, coin.collection_name, coin.country, coin.denomination, coin.year, coin.mint_mark,
    coin.grade, coin.composition, coin.notes,
  ].some(value => String(value ?? '').toLocaleLowerCase().includes(query)))
})
const collectionGroups = computed(() => groupCoinsByCollection(filteredCoins.value, collectionStore.collections, searchText.value))
const allCollectionGroups = computed(() => groupCoinsByCollection(coins.value, collectionStore.collections))

onMounted(loadCoins)

function toggleGroup(key) {
  expandedGroups.value = toggleCoinGroup(expandedGroups.value, key)
}

function isSubgroupExpanded(groupKey, subgroupKey) {
  return expandedSubgroups.value.has(coinSubgroupKey(groupKey, subgroupKey))
}

function toggleSubgroup(groupKey, subgroupKey) {
  expandedSubgroups.value = toggleCoinGroup(expandedSubgroups.value, coinSubgroupKey(groupKey, subgroupKey))
}

async function loadCoins() {
  loadError.value = ''
  try {
    await Promise.all([coinStore.fetchCoins(), collectionStore.fetchCollections()])
  } catch {
    loadError.value = 'We could not load your coin collection. Check your connection and try again.'
  }
}

function manageCollections(id) {
  router.push({ name: 'CoinCollections', query: { view: currentView.value, ...(id != null ? { collection: String(id) } : {}) } })
}

function groupEstimatedValue(group) {
  const fullGroup = allCollectionGroups.value.find(item => item.key === group.key)
  return (fullGroup?.coins || []).reduce((total, coin) => {
    const value = Number(String(coin.estimated_value ?? '').replace(/[$,\s]/g, ''))
    return total + (Number.isFinite(value) && value >= 0 ? value : 0)
  }, 0)
}

function editCoin(coin) {
  router.push({ name: 'CoinEdit', params: { id: coin.id }, query: { view: currentView.value } })
}

async function confirmDelete(coin) {
  const confirmed = await confirmDialogue.value.show({
    title: 'Remove coin',
    message: `Delete “${coin.name}” from your collection? This cannot be undone.`,
    okButton: 'Delete',
  })
  if (confirmed) {
    try {
      await coinStore.deleteCoin(coin.id)
    } catch {
      loadError.value = 'The coin could not be deleted. Please try again.'
    }
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0)
}
</script>

<style scoped>
.coin-page { max-width: 1200px; margin: 0 auto; padding: 2rem clamp(1rem, 3vw, 2.5rem) 4rem; }
.page-heading { display: flex; justify-content: space-between; align-items: center; gap: 1.5rem; margin-bottom: 1.5rem; }
.heading-actions { display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem; flex-wrap: wrap; }
.view-toggle { display: inline-flex; gap: 0.2rem; padding: 0.25rem; border: 1px solid #e1e6ef; border-radius: 0.7rem; background: white; }
.view-toggle__button { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.5rem 0.7rem; border: 0; border-radius: 0.45rem; background: transparent; color: #64748b; font: inherit; font-size: 0.85rem; cursor: pointer; }
.view-toggle__button.active { background: #edf2fb; color: #304d87; font-weight: 700; }
.view-toggle__button:focus-visible { outline: 2px solid #5575bb; outline-offset: 2px; }
.eyebrow { margin: 0 0 0.35rem; color: #a17421; letter-spacing: 0.14em; font-size: 0.72rem; font-weight: 800; }
h1 { display: flex; align-items: center; gap: 0.7rem; margin: 0; color: #17233b; font-size: clamp(1.7rem, 4vw, 2.25rem); }
h1 i { color: #bd8a2c; }
.page-subtitle { margin: 0.45rem 0 0; color: #64748b; }
.collection-summary { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; }
.summary-item { display: flex; align-items: center; gap: 0.8rem; min-width: 220px; padding: 1rem 1.2rem; border: 1px solid #e5eaf2; border-radius: 0.9rem; background: white; box-shadow: 0 5px 16px rgba(27,39,67,.04); }
.summary-icon { display: grid; width: 2.6rem; height: 2.6rem; place-items: center; border-radius: 0.75rem; background: #fbf2df; color: #9c701c; }
.summary-icon--green { background: #e7f5ef; color: #176b55; }
.summary-item strong, .summary-item span:last-child { display: block; }
.summary-item strong { color: #1e2b43; font-size: 1.15rem; }
.summary-item div span { margin-top: 0.15rem; color: #718096; font-size: 0.78rem; }
.collection-tools { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 1.5rem 0 1rem; }
.search-box { display: flex; align-items: center; gap: 0.65rem; width: min(100%, 440px); padding: 0.7rem 0.85rem; border: 1px solid #dfe5ef; border-radius: 0.7rem; background: white; color: #8390a5; }
.search-box:focus-within { border-color: #9aaedc; box-shadow: 0 0 0 3px rgba(76,111,184,.12); }
.search-box input { width: 100%; padding: 0; border: 0; outline: 0; color: #26344d; background: transparent; font: inherit; }
.result-count { color: #728096; font-size: 0.85rem; white-space: nowrap; }
.coin-grid { display: flex; flex-direction: column; gap: 1.4rem; }
.coin-group__header { display: flex; align-items: center; gap: .75rem; margin-bottom: 0.75rem; border-bottom: 1px solid #e4e9f2; }
.coin-group__header h2 { flex: 1; min-width: 0; margin: 0; font-size: 1.1rem; }
.collection-details-link { border: 0; background: transparent; color: #3659a7; font: inherit; font-size: .85rem; cursor: pointer; }
.collection-details-link:hover { text-decoration: underline; }
.empty-group { color: #718096; font-size: .9rem; margin: 0 0 1rem; }
.coin-group__toggle { display: flex; align-items: center; gap: 0.75rem; width: 100%; padding: 0.6rem 0.25rem; border: 0; background: transparent; color: #27344d; font: inherit; text-align: left; cursor: pointer; }
.coin-group__toggle:hover { color: #3659a7; }
.coin-group__toggle:focus-visible { outline: 2px solid #5575bb; outline-offset: 2px; }
.coin-group__toggle i { width: 1rem; font-size: 0.8rem; }
.coin-group__count { margin-left: auto; color: #78859a; font-size: 0.8rem; font-weight: 400; white-space: nowrap; }
.coin-subgroups { display: flex; flex-direction: column; gap: 1.25rem; }
.coin-subgroup__heading { margin: 0; color: #53617a; font-size: 0.9rem; }
.coin-subgroup__toggle { display: flex; align-items: center; gap: 0.65rem; width: 100%; padding: 0.65rem 0.75rem; border: 1px solid #e4e9f2; border-radius: 0.6rem; background: #f9fafc; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.coin-subgroup__toggle:hover { color: #3659a7; background: #f1f5fb; }
.coin-subgroup__toggle:focus-visible { outline: 2px solid #5575bb; outline-offset: 2px; }
.coin-subgroup__toggle i { width: 1rem; font-size: 0.75rem; }
.coin-subgroup__count { margin-left: auto; color: #78859a; font-size: 0.8rem; font-weight: 400; white-space: nowrap; }
.coin-subgroup .coin-group__grid { margin-top: 0.75rem; }
.coin-group__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 1rem; }
.state-panel { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 250px; gap: 0.6rem; padding: 2rem; border: 1px dashed #dbe2ed; border-radius: 1rem; background: rgba(255,255,255,.76); text-align: center; color: #66748b; }
.state-panel p { margin: 0; }
.state-panel--error { color: #9b3028; }
.empty-medallion { display: grid; width: 4rem; height: 4rem; place-items: center; border-radius: 50%; background: #fbf2df; color: #a17421; font-size: 1.7rem; }
.empty-state h2 { margin: 0.5rem 0 0; color: #26344d; }
.empty-state p { margin: 0 0 0.7rem; }
.spinner { width: 1.8rem; height: 1.8rem; border: 3px solid #e4e9f2; border-top-color: #9a752d; border-radius: 50%; animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 600px) { .page-heading { align-items: flex-start; flex-direction: column; } .heading-actions { width: 100%; justify-content: space-between; } .collection-tools { align-items: flex-start; flex-direction: column; } .search-box { width: 100%; box-sizing: border-box; } }
</style>
