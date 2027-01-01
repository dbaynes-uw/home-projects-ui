<template>
  <main class="collections-page">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><router-link :to="backRoute">← Coin collection</router-link><span> / Collections</span></nav>
    <header class="page-heading">
      <div><p class="eyebrow">COLLECTOR'S CABINET</p><h1>Coin Collections</h1><p>Keep the stories and references behind your coins.</p></div>
      <BaseButton v-if="!editing" type="button" variant="primary" :disabled="busy || loading" @click="startCreate">Add collection</BaseButton>
    </header>

    <p v-if="loading" role="status" class="notice">Loading collections…</p>
    <div v-else-if="loadError" class="notice error" role="alert">{{ loadError }} <button type="button" @click="loadData">Try again</button></div>
    <div v-else class="layout">
      <aside class="collection-list" aria-label="Collections">
        <p v-if="!collections.length" class="empty">No collections yet. Add one to get started.</p>
        <button v-for="item in sortedCollections" :key="item.id" type="button" class="collection-list__item" :class="{ active: selectedId === String(item.id) && !creating }" @click="selectCollection(item.id)">
          <span>{{ item.name }}</span><small>{{ coinCount(item.id) }} {{ coinCount(item.id) === 1 ? 'coin' : 'coins' }} · {{ formatCurrency(collectionEstimatedValue(item.id)) }}</small>
        </button>
      </aside>

      <section class="details-panel">
        <template v-if="editing">
          <h2>{{ creating ? 'New collection' : 'Edit collection' }}</h2>
          <form @submit.prevent="saveCollection">
            <BaseTextField id="collection-name" v-model="form.name" label="Name" maxlength="100" required />
            <BaseTextarea id="collection-description" v-model="form.description" label="Description / History" rows="6" />
            <BaseTextarea id="collection-notes" v-model="form.notes" label="Notes" rows="4" />
            <BaseTextarea id="collection-links" v-model="form.links" label="Reference links" rows="3" placeholder="One https:// link per line" />
            <p class="field-hint">Enter one HTTP or HTTPS link per line.</p>
            <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
            <div class="actions">
              <BaseButton type="submit" variant="primary" :disabled="busy">{{ busy ? 'Saving…' : 'Save collection' }}</BaseButton>
              <BaseButton type="button" variant="secondary" :disabled="busy" @click="cancelEdit">Cancel</BaseButton>
            </div>
          </form>
        </template>
        <template v-else-if="selectedCollection">
          <div class="details-header"><div><p class="eyebrow">COLLECTION DETAILS</p><h2>{{ selectedCollection.name }}</h2><p class="muted">{{ coinCount(selectedCollection.id) }} {{ coinCount(selectedCollection.id) === 1 ? 'coin' : 'coins' }} · {{ formatCurrency(collectionEstimatedValue(selectedCollection.id)) }} estimated value</p></div>
            <div class="actions"><BaseButton type="button" variant="primary" :disabled="busy" @click="startEdit">Edit</BaseButton><BaseButton type="button" variant="danger" :disabled="busy" @click="deleteCollection">Delete</BaseButton></div>
          </div>
          <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
          <section class="detail-section"><h3>Description / History</h3><p class="detail-text">{{ selectedCollection.description || 'No description yet.' }}</p></section>
          <section class="detail-section"><h3>Notes</h3><p class="detail-text">{{ selectedCollection.notes || 'No notes yet.' }}</p></section>
          <section class="detail-section"><h3>Reference links</h3><ul v-if="safeLinks.length"><li v-for="link in safeLinks" :key="link"><a :href="link" target="_blank" rel="noopener noreferrer">{{ link }}</a></li></ul><p v-else class="muted">No reference links yet.</p></section>
        </template>
        <div v-else class="empty"><h2>{{ selectedId ? 'Collection not found' : 'Select a collection' }}</h2><p>Choose a collection to view its story or add a new one.</p></div>
      </section>
    </div>
    <ConfirmDialogue ref="confirmDialogue" />
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextField from '@/components/ui/BaseTextField.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import ConfirmDialogue from '@/components/ConfirmDialogue.vue'
import { useCoinStore } from '@/stores/coins/CoinStore.js'
import { useCoinCollectionStore } from '@/stores/coins/CoinCollectionStore.js'
import { parseCoinCollectionLinks } from '@/utils/coinGroups.js'

const route = useRoute()
const router = useRouter()
const coinStore = useCoinStore()
const collectionStore = useCoinCollectionStore()
const confirmDialogue = ref(null)
const busy = ref(false)
const loading = ref(false)
const loadError = ref('')
const errorMessage = ref('')
const editing = ref(false)
const creating = ref(false)
const form = reactive({ name: '', description: '', notes: '', links: '' })
const selectedId = computed(() => typeof route.query.collection === 'string' ? route.query.collection : '')
const selectedCollection = computed(() => collectionStore.collections.find(item => String(item.id) === selectedId.value))
const collections = computed(() => collectionStore.collections)
const sortedCollections = computed(() => [...collections.value].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })))
const backRoute = computed(() => ({ name: 'Coins', query: { view: route.query.view === 'table' ? 'table' : 'cards' } }))
const safeLinks = computed(() => (selectedCollection.value?.reference_links || []).filter(link => {
  const parsed = parseCoinCollectionLinks(link)
  return parsed.error === null && parsed.links.length === 1 && parsed.links[0] === link
}))

onMounted(loadData)

async function loadData() {
  loading.value = true
  loadError.value = ''
  try {
    await Promise.all([collectionStore.fetchCollections(), coinStore.fetchCoins()])
  } catch {
    loadError.value = 'Unable to load collections. Check your connection and try again.'
  } finally {
    loading.value = false
  }
}

function coinCount(id) {
  return coinStore.allCoins.filter(coin => String(coin.coin_collection_id) === String(id)).length
}

function collectionEstimatedValue(id) {
  return coinStore.allCoins
    .filter(coin => String(coin.coin_collection_id) === String(id))
    .reduce((total, coin) => {
      const value = Number(String(coin.estimated_value ?? '').replace(/[$,\s]/g, ''))
      return total + (Number.isFinite(value) && value >= 0 ? value : 0)
    }, 0)
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

function selectCollection(id) {
  if (busy.value) return
  editing.value = false
  creating.value = false
  errorMessage.value = ''
  router.replace({ query: { ...route.query, collection: String(id) } })
}

function startCreate() {
  if (busy.value) return
  Object.assign(form, { name: '', description: '', notes: '', links: '' })
  creating.value = true
  editing.value = true
  errorMessage.value = ''
}

function startEdit() {
  const item = selectedCollection.value
  if (!item) return
  Object.assign(form, { name: item.name, description: item.description || '', notes: item.notes || '', links: (item.reference_links || []).join('\n') })
  creating.value = false
  editing.value = true
  errorMessage.value = ''
}

function cancelEdit() {
  editing.value = false
  creating.value = false
  errorMessage.value = ''
}

async function saveCollection() {
  const name = form.name.trim()
  const parsedLinks = parseCoinCollectionLinks(form.links)
  if (!name) { errorMessage.value = 'Please enter a collection name.'; return }
  if (parsedLinks.error) { errorMessage.value = parsedLinks.error; return }
  const payload = { name, description: form.description, notes: form.notes, reference_links: parsedLinks.links }
  busy.value = true
  errorMessage.value = ''
  try {
    const item = creating.value
      ? await collectionStore.createCollection(payload)
      : await collectionStore.updateCollection(selectedId.value, payload)
    editing.value = false
    creating.value = false
    await router.replace({ query: { ...route.query, collection: String(item.id) } })
  } catch (error) {
    errorMessage.value = error.response?.data?.errors?.join(' ') || 'Unable to save the collection. Please try again.'
  } finally {
    busy.value = false
  }
}

async function deleteCollection() {
  const item = selectedCollection.value
  if (!item || busy.value) return
  const count = coinCount(item.id)
  if (count) {
    errorMessage.value = `Move or delete all ${count} ${count === 1 ? 'coin' : 'coins'} before deleting this collection.`
    return
  }
  const confirmed = await confirmDialogue.value.show({ title: 'Delete collection', message: `Delete “${item.name}”? This cannot be undone.`, okButton: 'Delete' })
  if (!confirmed) return
  busy.value = true
  errorMessage.value = ''
  try {
    await collectionStore.deleteCollection(item.id)
    const query = { ...route.query }
    delete query.collection
    await router.replace({ query })
  } catch (error) {
    errorMessage.value = error.response?.data?.errors?.join(' ') || 'Unable to delete the collection. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.collections-page { max-width: 1150px; margin: auto; padding: 1.5rem clamp(1rem, 3vw, 2.5rem) 4rem; color: #26344d; }
.breadcrumbs { margin-bottom: 1.5rem; color: #8190a8; font-size: .88rem; }.breadcrumbs a, a { color: #3659a7; }
.page-heading, .details-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
.page-heading { margin-bottom: 1.5rem; }.page-heading h1, .details-header h2 { margin: 0; }.page-heading p:last-child { color: #64748b; margin: .4rem 0 0; }
.eyebrow { color: #a17421; letter-spacing: .12em; font-size: .7rem; font-weight: 800; margin: 0 0 .35rem; }
.layout { display: grid; grid-template-columns: minmax(210px, 280px) minmax(0, 1fr); gap: 1rem; align-items: start; }
.collection-list, .details-panel { background: white; border: 1px solid #e5eaf2; border-radius: .9rem; box-shadow: 0 8px 24px rgba(27,39,67,.05); padding: 1rem; }
.details-panel { padding: clamp(1rem, 3vw, 1.75rem); min-height: 16rem; }.details-panel h2 { margin: 0 0 1rem; }
.collection-list__item { display: flex; justify-content: space-between; gap: 1rem; width: 100%; padding: .8rem; border: 0; border-radius: .5rem; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.collection-list__item:hover, .collection-list__item.active { background: #edf2fb; color: #304d87; }.collection-list__item small { color: #718096; white-space: nowrap; }
.detail-section { margin-top: 1.5rem; border-top: 1px solid #edf0f5; padding-top: 1rem; }.detail-section h3 { font-size: 1rem; margin: 0 0 .6rem; }.detail-section p { margin: 0; }.detail-text { white-space: pre-wrap; overflow-wrap: anywhere; }.detail-section a { overflow-wrap: anywhere; }
.actions { display: flex; flex-wrap: wrap; gap: .6rem; }.field-hint, .muted, .empty { color: #718096; }.field-hint { font-size: .8rem; margin-top: -.5rem; }.error { color: #a32920; }.notice { padding: 1rem; background: white; border-radius: .6rem; }
@media (max-width: 650px) { .layout { grid-template-columns: 1fr; } }
</style>
