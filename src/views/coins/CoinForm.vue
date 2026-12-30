<template>
  <main class="coin-form-page">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <router-link :to="collectionRoute"><i class="fas fa-coins"></i> Collection</router-link>
      <i class="fas fa-chevron-right" aria-hidden="true"></i>
      <span>{{ isEditing ? 'Edit coin' : 'Add a coin' }}</span>
    </nav>

    <header class="form-heading">
      <span class="form-medallion"><i class="fas fa-coins"></i></span>
      <div>
        <p class="eyebrow">COLLECTOR'S CABINET</p>
        <h1>{{ isEditing ? 'Edit coin' : 'Add to your collection' }}</h1>
        <p>{{ isEditing ? 'Update the details for this piece.' : 'Record the details and value of a new piece.' }}</p>
      </div>
    </header>

    <form class="coin-form" @submit.prevent="saveCoin">
      <fieldset :disabled="isLoading" class="form-fields">
        <section class="form-section">
          <h2>Identification</h2>
          <div class="field-grid">
            <BaseTextField
              v-if="!isEditing"
              id="coin-quantity"
              v-model="quantity"
              label="Quantity"
              type="text"
              inputmode="numeric"
              pattern="[0-9]{1,3}"
              maxlength="3"
              hint="Create 1–100 separate, identical coin records. Prices are per coin."
              required
            />
            <BaseSelect
              id="coin-collection"
              :model-value="collectionChoice"
              :items="collectionOptions"
              label="Collection / Group"
              hint="Choose a collection to fill matching blank details; mixed values remain unchanged."
              @update:model-value="handleCollectionChoice"
            />
            <BaseTextField
              v-if="collectionChoice === NEW_COLLECTION"
              v-model="form.collection_name"
              label="New collection name"
              placeholder="e.g. Wheat Pennies"
              maxlength="100"
              required
            />            
            <BaseSelect
              id="coin-name"
              :model-value="nameChoice"
              :items="nameOptions"
              label="Coin name"
              include-empty-option
              empty-option-label="Select a coin name"
              hint="Choose an existing name or add a new one."
              required
              @update:model-value="handleNameChoice"
            />
            <BaseTextField
              v-if="nameChoice === NEW_NAME"
              id="new-coin-name"
              v-model="form.name"
              label="New coin name"
              placeholder="e.g. Morgan Silver Dollar"
              maxlength="255"
              required
            />
            <BaseTextField v-model="form.country" label="Country" placeholder="United States" />
            <BaseSelect
              id="coin-denomination"
              :model-value="denominationChoice"
              :items="denominationOptions"
              label="Denomination"
              include-empty-option
              empty-option-label="No denomination"
              hint="Choose an existing denomination or add a new one."
              @update:model-value="handleAttributeChoice('denomination', $event)"
            />
            <BaseTextField
              v-if="denominationChoice === NEW_ATTRIBUTE"
              id="new-coin-denomination"
              v-model="form.denomination"
              label="New denomination"
              placeholder="e.g. One dollar"
              maxlength="255"
              required
            />
            <BaseTextField v-model="form.year" label="Year" type="text" inputmode="numeric" maxlength="4" pattern="[0-9]{1,4}" hint="Enter a year from 1 to 9999." />
            <BaseTextField v-model="form.mint_mark" label="Mint mark" placeholder="e.g. S, D, or none" />
            <BaseSelect
              id="coin-grade"
              :model-value="gradeChoice"
              :items="gradeOptions"
              label="Grade"
              include-empty-option
              empty-option-label="No grade"
              hint="Choose an existing grade or add a new one."
              @update:model-value="handleAttributeChoice('grade', $event)"
            />
            <BaseTextField
              v-if="gradeChoice === NEW_ATTRIBUTE"
              id="new-coin-grade"
              v-model="form.grade"
              label="New grade"
              placeholder="e.g. MS-65"
              maxlength="255"
              required
            />
            <BaseSelect
              id="coin-composition"
              :model-value="compositionChoice"
              :items="compositionOptions"
              label="Composition"
              include-empty-option
              empty-option-label="No composition"
              hint="Choose an existing composition or add a new one."
              @update:model-value="handleAttributeChoice('composition', $event)"
            />
            <BaseTextField
              v-if="compositionChoice === NEW_ATTRIBUTE"
              id="new-coin-composition"
              v-model="form.composition"
              label="New composition"
              placeholder="e.g. 90% silver"
              maxlength="255"
              required
            />
            <BaseTextField v-model="form.date_acquired" label="Date acquired" type="date" />
          </div>
        </section>

        <section class="form-section">
          <h2>Value and notes</h2>
          <div class="field-grid">
            <BaseTextField
              v-model="form.purchase_price"
              label="Purchase price (USD)"
              type="text"
              inputmode="decimal"
              prepend-icon="currency-usd"
              placeholder="0.00"
              @focus="unformatCurrencyInput('purchase_price')"
              @blur="formatCurrencyInput('purchase_price')"
            />
            <BaseTextField
              v-model="form.estimated_value"
              label="Estimated value (USD)"
              type="text"
              inputmode="decimal"
              prepend-icon="currency-usd"
              placeholder="0.00"
              @focus="unformatCurrencyInput('estimated_value')"
              @blur="formatCurrencyInput('estimated_value')"
            />
            <BaseTextField v-model="form.url_to_reference" label="Reference URL" type="url" placeholder="https://…" />
            <BaseTextarea v-model="form.notes" label="Notes" rows="4" placeholder="Condition, provenance, or other details…" class="notes-field" />
          </div>
        </section>
      </fieldset>

      <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
      <div class="form-actions">
        <BaseButton type="submit" variant="primary" :disabled="isLoading || !collectionsReady || !form.name.trim()">
          <i v-if="isLoading" class="fas fa-spinner fa-spin" aria-hidden="true"></i>
          {{ isLoading ? 'Saving…' : isEditing ? 'Save changes' : Number(quantity) > 1 ? `Add ${quantity} coins` : 'Add coin' }}
        </BaseButton>
        <BaseButton type="button" variant="secondary" :disabled="isLoading" @click="router.push(collectionRoute)">Cancel</BaseButton>
      </div>
    </form>
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextField from '@/components/ui/BaseTextField.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { useCoinStore } from '@/stores/coins/CoinStore.js'
import { useCoinCollectionStore } from '@/stores/coins/CoinCollectionStore.js'
import { applyCollectionCoinDefaults, coinCollectionAssignment, getCollectionCoinDefaultsById, getCoinFieldValues, getCoinGrades, getCoinNames, isValidCoinQuantity } from '@/utils/coinGroups.js'

const props = defineProps({ id: { type: [String, Number], default: null } })
const router = useRouter()
const route = useRoute()
const coinStore = useCoinStore()
const collectionStore = useCoinCollectionStore()
const isEditing = computed(() => Boolean(props.id))
const isLoading = computed(() => coinStore.isLoading || collectionStore.loading)
const collectionsReady = ref(false)
const errorMessage = ref('')
const form = reactive(emptyCoin())
const quantity = ref('1')
const NEW_NAME = 'new'
const nameChoice = ref('')
const NEW_ATTRIBUTE = 'new'
const denominationChoice = ref('')
const gradeChoice = ref('')
const compositionChoice = ref('')
const NEW_COLLECTION = '__create_new_collection__'
const collectionChoice = ref('')
let autoFilledDetails = {}
const currencyFields = ['purchase_price', 'estimated_value']
const returnView = route.query.view === 'table' ? 'table' : 'cards'
const collectionRoute = computed(() => ({ name: 'Coins', query: { view: returnView } }))
const nameOptions = computed(() => {
  const names = getCoinNames(coinStore.allCoins)
  const current = isEditing.value ? String(form.name ?? '').trim() : ''
  if (current && !names.some(name => name.toLocaleLowerCase() === current.toLocaleLowerCase())) {
    names.push(current)
    names.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
  }
  return [
    ...names.map(name => ({ value: `existing:${name}`, title: name })),
    { value: NEW_NAME, title: 'Add a new coin name…' },
  ]
})
const collectionOptions = computed(() => [
  { value: '', title: 'No collection' },
  ...[...collectionStore.collections].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    .map(collection => ({ value: `existing:${collection.id}`, title: collection.name })),
  { value: NEW_COLLECTION, title: 'Create a new collection…' },
])
const denominationOptions = computed(() => attributeOptions('denomination', 'Add a new denomination…'))
const gradeOptions = computed(() => [
  ...getCoinGrades(coinStore.allCoins, isEditing.value ? form.grade : '').map(grade => ({ value: `existing:${grade}`, title: grade })),
  { value: NEW_ATTRIBUTE, title: 'Add a new grade…' },
])
const compositionOptions = computed(() => attributeOptions('composition', 'Add a new composition…'))

function attributeOptions(field, newLabel) {
  const values = getCoinFieldValues(coinStore.allCoins, field)
  const current = isEditing.value ? String(form[field] ?? '').trim() : ''
  if (current && !values.some(value => value.toLocaleLowerCase() === current.toLocaleLowerCase())) {
    values.push(current)
    values.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
  }
  return [
    ...values.map(value => ({ value: `existing:${value}`, title: value })),
    { value: NEW_ATTRIBUTE, title: newLabel },
  ]
}

function currentAttributeChoice(value, options) {
  const current = String(value ?? '').trim().toLocaleLowerCase()
  return options.find(option => option.value.startsWith('existing:') && option.title.toLocaleLowerCase() === current)?.value || ''
}

function cleanCurrencyInput(value) {
  return String(value ?? '').replace(/[$,\s]/g, '')
}

function isValidCurrencyInput(value) {
  return value === '' || /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value)
}

function unformatCurrencyInput(field) {
  form[field] = cleanCurrencyInput(form[field])
}

function formatCurrencyInput(field) {
  const value = cleanCurrencyInput(form[field])
  if (!value || !isValidCurrencyInput(value)) return
  form[field] = Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

onMounted(async () => {
  errorMessage.value = ''
  try {
    await Promise.all([coinStore.fetchCoins(), collectionStore.fetchCollections()])
    collectionsReady.value = true
  } catch {
    errorMessage.value = 'We could not load coin collections. Return to your collection and try again.'
  }
  if (isEditing.value) {
    try {
      const coin = await coinStore.fetchCoin(props.id)
      Object.assign(form, coin)
      const currentName = String(coin.name || '').trim()
      nameChoice.value = nameOptions.value.find(option =>
        option.value.startsWith('existing:') && option.title.toLocaleLowerCase() === currentName.toLocaleLowerCase()
      )?.value || ''
      denominationChoice.value = currentAttributeChoice(coin.denomination, denominationOptions.value)
      gradeChoice.value = currentAttributeChoice(coin.grade, gradeOptions.value)
      compositionChoice.value = currentAttributeChoice(coin.composition, compositionOptions.value)
      collectionChoice.value = coin.coin_collection_id != null ? `existing:${coin.coin_collection_id}` : ''
      if (coin.coin_collection_id != null && !collectionOptions.value.some(option => option.value === collectionChoice.value)) {
        collectionsReady.value = false
        errorMessage.value = 'This coin’s collection could not be loaded. Return to your collection and try again.'
      }
    } catch {
      errorMessage.value = 'We could not load this coin. Return to your collection and try again.'
    }
  }
})

function handleNameChoice(choice) {
  delete autoFilledDetails.name
  nameChoice.value = choice || ''
  form.name = nameChoice.value.startsWith('existing:')
    ? nameChoice.value.slice('existing:'.length)
    : ''
}

function handleAttributeChoice(field, choice) {
  delete autoFilledDetails[field]
  const selected = choice || ''
  if (field === 'denomination') denominationChoice.value = selected
  else if (field === 'grade') gradeChoice.value = selected
  else if (field === 'composition') compositionChoice.value = selected
  form[field] = selected.startsWith('existing:') ? selected.slice('existing:'.length) : ''
}

function handleCollectionChoice(choice) {
  collectionChoice.value = choice || ''
  const collectionId = collectionChoice.value.startsWith('existing:') ? collectionChoice.value.slice('existing:'.length) : null
  form.coin_collection_id = collectionId
  form.collection_name = collectionStore.collections.find(item => String(item.id) === collectionId)?.name || ''
  const defaults = collectionId
    ? getCollectionCoinDefaultsById(coinStore.allCoins, collectionId)
    : {}
  const previous = { name: form.name, denomination: form.denomination, composition: form.composition }
  const { values, applied } = applyCollectionCoinDefaults(form, autoFilledDetails, defaults)
  autoFilledDetails = applied
  for (const field of ['name', 'denomination', 'composition']) form[field] = values[field]
  if (previous.name !== form.name) {
    nameChoice.value = currentAttributeChoice(form.name, nameOptions.value) || (form.name ? NEW_NAME : '')
  }
  if (previous.denomination !== form.denomination) {
    denominationChoice.value = currentAttributeChoice(form.denomination, denominationOptions.value) || (form.denomination ? NEW_ATTRIBUTE : '')
  }
  if (previous.composition !== form.composition) {
    compositionChoice.value = currentAttributeChoice(form.composition, compositionOptions.value) || (form.composition ? NEW_ATTRIBUTE : '')
  }
}

async function saveCoin() {
  if (!collectionsReady.value) {
    errorMessage.value = 'Collections are unavailable. Return to your collection and try again.'
    return
  }
  if (!form.name.trim()) {
    errorMessage.value = 'Please enter a coin name.'
    return
  }
  if (!isEditing.value && !isValidCoinQuantity(quantity.value)) {
    errorMessage.value = 'Quantity must be a whole number between 1 and 100.'
    return
  }
  const year = String(form.year ?? '')
  if (year && (!/^[0-9]{1,4}$/.test(year) || Number(year) < 1)) {
    errorMessage.value = 'Please enter a year from 1 to 9999.'
    return
  }
  if (collectionChoice.value === NEW_COLLECTION && !form.collection_name.trim()) {
    errorMessage.value = 'Please enter a name for the new collection, or choose No collection.'
    return
  }
  if (denominationChoice.value === NEW_ATTRIBUTE && !form.denomination.trim()) {
    errorMessage.value = 'Please enter a new denomination or choose No denomination.'
    return
  }
  if (gradeChoice.value === NEW_ATTRIBUTE && !form.grade.trim()) {
    errorMessage.value = 'Please enter a new grade or choose No grade.'
    return
  }
  if (compositionChoice.value === NEW_ATTRIBUTE && !form.composition.trim()) {
    errorMessage.value = 'Please enter a new composition or choose No composition.'
    return
  }
  if (currencyFields.some(field => !isValidCurrencyInput(cleanCurrencyInput(form[field])))) {
    errorMessage.value = 'Enter purchase price and estimated value as non-negative USD amounts with up to two decimal places.'
    return
  }
  errorMessage.value = ''
  const payload = { ...form, name: form.name.trim() }
  for (const field of currencyFields) payload[field] = cleanCurrencyInput(payload[field])
  delete payload.coin_collection_id
  delete payload.collection_name
  Object.assign(payload, coinCollectionAssignment(collectionChoice.value, form.collection_name))
  try {
    if (isEditing.value) await coinStore.updateCoin(payload)
    else if (Number(quantity.value) === 1) await coinStore.createCoin(payload)
    else await coinStore.createCoins(payload, Number(quantity.value))
    router.push(collectionRoute.value)
  } catch (error) {
    const messages = error.response?.data?.errors
    errorMessage.value = Array.isArray(messages) ? messages.join(' ') :
      !isEditing.value && Number(quantity.value) > 1 && (!error.response || error.response.status >= 500)
        ? 'The result could not be confirmed. Check your collection before retrying to avoid duplicate coins.'
        : 'The coin could not be saved. Check the fields and try again.'
  }
}

function emptyCoin() {
  return {
    name: '', collection_name: '', coin_collection_id: null, country: '', denomination: '', year: '', mint_mark: '', grade: '',
    composition: '', purchase_price: '', estimated_value: '', date_acquired: '',
    notes: '', url_to_reference: '',
  }
}
</script>

<style scoped>
.coin-form-page { max-width: 920px; margin: 0 auto; padding: 1.5rem clamp(1rem, 3vw, 2rem) 4rem; }
.breadcrumbs { display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1.5rem; color: #8190a8; font-size: 0.88rem; }
.breadcrumbs a { color: #3659a7; text-decoration: none; }
.breadcrumbs a:hover { text-decoration: underline; }
.form-heading { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
.form-medallion { display: grid; flex: 0 0 3.5rem; width: 3.5rem; height: 3.5rem; place-items: center; border-radius: 1rem; background: linear-gradient(145deg, #f8e7b5, #c89735); color: #60430d; font-size: 1.5rem; }
.eyebrow { margin: 0 0 0.2rem; color: #a17421; letter-spacing: 0.13em; font-size: 0.7rem; font-weight: 800; }
.form-heading h1 { margin: 0; color: #17233b; font-size: clamp(1.6rem, 4vw, 2rem); }
.form-heading p:last-child { margin: 0.3rem 0 0; color: #64748b; }
.coin-form { padding: clamp(1rem, 3vw, 1.75rem); border: 1px solid #e5eaf2; border-radius: 1rem; background: white; box-shadow: 0 10px 32px rgba(27,39,67,.06); }
.form-fields { margin: 0; padding: 0; border: 0; }
.form-section + .form-section { margin-top: 1.7rem; padding-top: 1.5rem; border-top: 1px solid #edf0f5; }
.form-section h2 { margin: 0 0 1rem; color: #27344d; font-size: 1.05rem; }
.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 1.25rem; }
.notes-field { grid-column: 1 / -1; }
.form-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; }
.form-error { margin: 1rem 0 0; padding: 0.75rem 1rem; border-radius: 0.6rem; background: #fff1f0; color: #9b3028; }
@media (max-width: 620px) { .field-grid { grid-template-columns: 1fr; } .notes-field { grid-column: auto; } }
</style>
