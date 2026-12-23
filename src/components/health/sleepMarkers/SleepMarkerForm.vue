<template>
  <form class="sleep-marker-form" @submit.prevent="handleSubmit">
    <div class="form-grid">
      <BaseTextField id="sleep-date" v-model="formData.sleep_date" label="Sleep Date" type="date" hint="The date you went to bed." required />
      <BaseTextField id="actual-bedtime" v-model="formData.actual_bedtime" label="Actual Bed Time" type="time" required />
      <BaseTextField id="wake-time" v-model="formData.scheduled_waketime" label="Wake Up Time" type="time" required />
      <BaseTextField id="not-sleeping" v-model="formData.awakeMinutes" label="Time Not Sleeping (minutes)" type="number" min="0" step="1" required />
      <BaseTextField id="interruptions" v-model="formData.interruptions" label="Get Up Interruptions" type="number" min="0" step="1" required />
    </div>

    <BaseTextarea id="sleep-notes" v-model="formData.sleep_notes" label="Sleep Notes" rows="3" placeholder="Optional notes about your sleep" />

    <section v-if="!result.error" class="sleep-summary" aria-label="Calculated sleep results" aria-live="polite">
      <div><span>Time in bed</span><strong>{{ formatSleepMinutes(result.timeInBed) }}</strong></div>
      <div><span>Time asleep</span><strong>{{ formatSleepMinutes(result.timeAsleep) }}</strong></div>
      <div><span>Sleep score</span><strong>{{ result.rating }}</strong></div>
      <p>{{ result.explanation }}</p>
    </section>
    <p v-if="attempted && (result.error || !formData.sleep_date)" class="form-error" role="alert">
      {{ !formData.sleep_date ? 'Sleep date is required.' : result.error }}
    </p>

    <div class="form-actions">
      <BaseButton type="button" variant="ghost" @click="$emit('cancel')">Cancel</BaseButton>
      <BaseButton type="submit" variant="success" icon="content-save">{{ sleepMarker?.id ? 'Update Entry' : 'Save Entry' }}</BaseButton>
    </div>
  </form>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import BaseTextField from '@/components/ui/BaseTextField.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { calculateSleepEntry, durationMinutes, formatSleepMinutes } from '@/utils/sleepEntry.js'

const props = defineProps({ sleepMarker: { type: Object, default: null } })
const emit = defineEmits(['save', 'cancel'])
const attempted = ref(false)
const formData = ref({})

function yesterday() {
  const date = new Date()
  date.setDate(date.getDate() - 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

watch(() => props.sleepMarker, marker => {
  formData.value = {
    id: marker?.id,
    sleep_date: marker?.sleep_date || yesterday(),
    actual_bedtime: marker?.actual_bedtime || '',
    scheduled_waketime: marker?.scheduled_waketime || '',
    awakeMinutes: durationMinutes(marker?.awake) ?? 0,
    interruptions: marker?.interruptions ?? 0,
    sleep_notes: marker?.sleep_notes || '',
  }
  attempted.value = false
}, { immediate: true })

const result = computed(() => calculateSleepEntry({
  actualBedtime: formData.value.actual_bedtime,
  wakeTime: formData.value.scheduled_waketime,
  awakeMinutes: formData.value.awakeMinutes,
  interruptions: formData.value.interruptions,
}))

function handleSubmit() {
  attempted.value = true
  if (!formData.value.sleep_date || result.value.error) return
  emit('save', {
    id: formData.value.id,
    sleep_date: formData.value.sleep_date,
    actual_bedtime: formData.value.actual_bedtime,
    scheduled_waketime: formData.value.scheduled_waketime,
    awake: `${result.value.awake}m`,
    interruptions: Number(formData.value.interruptions),
    sleep_notes: formData.value.sleep_notes,
    time_in_bed: `${result.value.timeInBed}m`,
    time_asleep: `${result.value.timeAsleep}m`,
    sleep_score: null,
    sleep_score_rating: result.value.rating,
    sleep_score_explained: result.value.explanation,
  })
}
</script>

<style scoped>
.sleep-marker-form { width: 100%; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 1.25rem; }
.sleep-summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.8rem; margin-top: 1rem; padding: 1rem; border: 1px solid #dfe7f5; border-radius: 0.75rem; background: #f7f9ff; }
.sleep-summary div { display: flex; flex-direction: column; gap: 0.25rem; }
.sleep-summary span { color: #64748b; font-size: 0.8rem; }
.sleep-summary strong { color: #263b68; }
.sleep-summary p { grid-column: 1 / -1; margin: 0; color: #52617a; font-size: 0.85rem; }
.form-error { color: #b42318; margin: 1rem 0 0; }
.form-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.25rem; }
@media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } .sleep-summary { grid-template-columns: 1fr; } }
</style>