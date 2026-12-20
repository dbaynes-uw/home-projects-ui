<template>
  <article class="coin-card">
    <header class="coin-card__header">
      <div class="coin-card__medallion" aria-hidden="true"><i class="fas fa-coins"></i></div>
      <div class="coin-card__heading">
        <p v-if="coin.country" class="coin-card__country">{{ coin.country }}</p>
        <h3>{{ coin.name }}</h3>
        <p class="coin-card__subtitle">{{ [coin.denomination, coin.year].filter(Boolean).join(' · ') || 'Coin collection' }}</p>
      </div>
      <button class="icon-button" type="button" :aria-label="`Edit ${coin.name}`" @click="$emit('edit', coin)">
        <i class="fas fa-pen"></i>
      </button>
    </header>

    <dl class="coin-card__details">
      <div v-if="coin.mint_mark"><dt>Mint mark</dt><dd>{{ coin.mint_mark }}</dd></div>
      <div v-if="coin.grade"><dt>Grade</dt><dd>{{ coin.grade }}</dd></div>
      <div v-if="coin.composition"><dt>Composition</dt><dd>{{ coin.composition }}</dd></div>
      <div v-if="coin.date_acquired"><dt>Acquired</dt><dd>{{ formatDate(coin.date_acquired) }}</dd></div>
      <div><dt>Purchase</dt><dd>{{ formatCurrency(coin.purchase_price) }}</dd></div>
      <div><dt>Estimated value</dt><dd class="coin-card__value">{{ formatCurrency(coin.estimated_value) }}</dd></div>
    </dl>

    <p v-if="coin.notes" class="coin-card__notes">{{ coin.notes }}</p>

    <footer class="coin-card__footer">
      <a v-if="referenceUrl" :href="referenceUrl" target="_blank" rel="noopener noreferrer" class="reference-link">
        <i class="fas fa-arrow-up-right-from-square"></i> Reference
      </a>
      <span v-else></span>
      <button class="delete-button" type="button" :aria-label="`Delete ${coin.name}`" @click="$emit('delete', coin)">
        <i class="fas fa-trash-alt"></i> Delete
      </button>
    </footer>
  </article>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  coin: { type: Object, required: true },
})

defineEmits(['edit', 'delete'])

const referenceUrl = computed(() => {
  const value = props.coin.url_to_reference?.trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
})

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount)
    ? new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(amount)
    : '—'
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat().format(date)
}
</script>

<style scoped>
.coin-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 1.15rem;
  border: 1px solid #e4e9f2;
  border-radius: 1rem;
  background: linear-gradient(145deg, #fff 0%, #fbfcff 100%);
  box-shadow: 0 8px 24px rgba(27, 39, 67, 0.07);
}
.coin-card__header { display: flex; align-items: center; gap: 0.85rem; }
.coin-card__medallion {
  display: grid;
  flex: 0 0 3rem;
  width: 3rem;
  height: 3rem;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(145deg, #f8e7b5, #c89735);
  color: #60430d;
  font-size: 1.25rem;
  box-shadow: inset 0 0 0 3px rgba(255,255,255,.55);
}
.coin-card__heading { flex: 1; min-width: 0; }
.coin-card__heading h3 { margin: 0.1rem 0; color: #17233b; font-size: 1.1rem; overflow-wrap: anywhere; }
.coin-card__country, .coin-card__subtitle { margin: 0; color: #64748b; font-size: 0.83rem; }
.coin-card__country { text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.68rem; font-weight: 700; }
.icon-button, .delete-button {
  border: 0;
  background: transparent;
  color: #52617a;
  cursor: pointer;
  font: inherit;
}
.icon-button { padding: 0.55rem; border-radius: 0.55rem; }
.icon-button:hover { background: #edf2fb; color: #334e8c; }
.coin-card__details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem 1rem;
  margin: 1.2rem 0 0;
  padding: 1rem 0;
  border-top: 1px solid #edf0f5;
  border-bottom: 1px solid #edf0f5;
}
.coin-card__details dt { color: #77839a; font-size: 0.72rem; }
.coin-card__details dd { margin: 0.15rem 0 0; color: #27344d; font-size: 0.9rem; font-weight: 600; overflow-wrap: anywhere; }
.coin-card__details .coin-card__value { color: #176b55; }
.coin-card__notes { margin: 0.9rem 0 0; color: #59667b; font-size: 0.86rem; white-space: pre-wrap; overflow-wrap: anywhere; }
.coin-card__footer { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-top: auto; padding-top: 1rem; }
.reference-link, .delete-button { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.83rem; text-decoration: none; }
.reference-link { color: #3659a7; font-weight: 600; }
.delete-button { color: #b42318; }
.delete-button:hover { color: #7a1710; }
</style>
