<script setup lang="ts">
import type { Field } from './measurements'
defineProps<{
  field: Field
  label: string
  value: string
  unit: string
  error?: string
  compact?: boolean
}>()
defineEmits<{ edit: [field: Field, value: string] }>()
</script>

<template>
  <label class="quantity block min-w-0">
    <span :class="compact ? 'sr-only' : 'field-name'">{{ label }}</span>
    <span class="control flex items-center">
      <input
        :id="field"
        :inputmode="field === 'age' || field === 'feet' ? 'numeric' : 'decimal'"
        :value="value"
        type="text"
        autocomplete="off"
        required
        :aria-invalid="!!error"
        :aria-describedby="error"
        @input="$emit('edit', field, ($event.target as HTMLInputElement).value)"
      />
      <span class="unit">{{ unit }}</span>
    </span>
  </label>
</template>
