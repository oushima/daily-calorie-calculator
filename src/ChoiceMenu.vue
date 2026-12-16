<script setup lang="ts" generic="T extends string">
import { computed, nextTick, onUnmounted, ref, useTemplateRef } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'

const props = defineProps<{
  id: string
  label: string
  options: readonly { value: T; label: string; description?: string; lang?: string }[]
  compact?: boolean
  describedBy?: string
}>()
const model = defineModel<T>({ required: true })
const trigger = useTemplateRef('trigger')
const list = useTemplateRef('list')
const selected = computed(() => props.options.findIndex((item) => item.value === model.value))
const expanded = ref(false)
const active = ref(0)
const above = ref(false)
const limit = ref(0)
let listeners: AbortController | undefined
let query = ''
let lastKey = 0

function position() {
  const anchor = trigger.value
  const menu = list.value
  if (!anchor || !menu) return
  const { top, bottom } = anchor.getBoundingClientRect()
  const viewport = window.visualViewport
  const start = viewport?.offsetTop ?? 0
  const end = start + (viewport?.height ?? window.innerHeight)
  if (bottom <= start || top >= end) {
    close()
    return
  }
  const below = end - bottom - 16
  const over = top - start - 16
  above.value = below < menu.scrollHeight + 2 && over > below
  limit.value = Math.max(0, Math.floor(above.value ? over : below))
}

function highlight(index: number) {
  active.value = Math.min(props.options.length - 1, Math.max(index, 0))
  nextTick(() => {
    const menu = list.value
    const row = menu?.children[active.value]
    if (!expanded.value || !menu || !(row instanceof HTMLElement)) return
    const top = row.offsetTop - 6
    const bottom = row.offsetTop + row.offsetHeight + 6
    if (top < menu.scrollTop) menu.scrollTop = top
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight
  })
}

function close() {
  expanded.value = false
  listeners?.abort()
  listeners = undefined
  query = ''
}
onUnmounted(close)

function open() {
  if (expanded.value) return
  trigger.value?.focus({ preventScroll: true })
  expanded.value = true
  position()
  if (!expanded.value) return
  highlight(selected.value)
  listeners = new AbortController()
  const options = { signal: listeners.signal, passive: true }
  window.addEventListener(
    'pointerdown',
    (event) => {
      if (event.target instanceof Node && !trigger.value?.parentElement?.contains(event.target))
        close()
    },
    options,
  )
  window.addEventListener('resize', position, options)
  window.addEventListener('scroll', position, options)
  window.visualViewport?.addEventListener('resize', position, options)
  window.visualViewport?.addEventListener('scroll', position, options)
}

function choose(index: number) {
  const item = props.options[index]
  if (item) model.value = item.value
  close()
}

function keydown(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.isComposing) return
  if (event.altKey && event.key === 'ArrowUp' && expanded.value) {
    event.preventDefault()
    choose(active.value)
    return
  }
  const key = event.key
  if (key === 'Tab') {
    if (expanded.value) choose(active.value)
    return
  }
  if (key === 'Escape') {
    if (!expanded.value) return
    event.preventDefault()
    close()
    return
  }
  if (key === ' ' || key === 'Enter') {
    event.preventDefault()
    if (event.repeat) return
    if (expanded.value) choose(active.value)
    else open()
    return
  }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageUp', 'PageDown'].includes(key)) {
    event.preventDefault()
    const wasOpen = expanded.value
    open()
    if (key === 'Home' || key === 'PageUp') highlight(0)
    else if (key === 'End' || key === 'PageDown') highlight(props.options.length - 1)
    else if (wasOpen) highlight(active.value + (key === 'ArrowDown' ? 1 : -1))
    return
  }
  if (key.length !== 1 || event.altKey) return
  event.preventDefault()
  open()
  const letter = key.toLocaleLowerCase()
  query = event.timeStamp - lastKey > 600 || query === letter ? letter : query + letter
  lastKey = event.timeStamp
  const count = props.options.length
  const start = active.value + (query.length === 1 ? 1 : 0)
  for (let i = 0; i < count; i++) {
    const index = (start + i) % count
    if (props.options[index]?.label.toLocaleLowerCase().startsWith(query)) {
      highlight(index)
      break
    }
  }
}
</script>

<template>
  <div class="choice relative" :class="{ 'choice-compact': compact }">
    <div
      :id="id"
      ref="trigger"
      class="choice-trigger flex items-center"
      :class="compact ? 'language' : 'control'"
      role="combobox"
      tabindex="0"
      :aria-label="label"
      :aria-describedby="describedBy"
      :aria-expanded="expanded"
      :aria-controls="id + '-options'"
      :aria-activedescendant="expanded ? id + '-option-' + options[active]?.value : undefined"
      @click="expanded ? close() : open()"
      @keydown="keydown"
      @blur="close"
    >
      <slot />
      <span class="choice-value">{{ options[selected]?.label }}</span>
      <ChevronDown class="choice-chevron" :size="compact ? 16 : 20" aria-hidden="true" />
    </div>
    <ul
      :id="id + '-options'"
      ref="list"
      class="choice-options"
      :class="{ 'opens-above': above }"
      :style="{ maxHeight: limit + 'px' }"
      role="listbox"
      :aria-label="label"
      :aria-hidden="!expanded"
      :inert="!expanded"
      @mousedown.prevent
    >
      <li
        v-for="(item, index) in options"
        :key="item.value"
        :id="id + '-option-' + item.value"
        role="option"
        :aria-selected="model === item.value"
        :class="{ highlighted: active === index }"
        :lang="item.lang"
        @click="choose(index)"
      >
        <span
          >{{ item.label }}<small v-if="item.description">{{ item.description }}</small></span
        >
        <Check v-if="model === item.value" :size="18" aria-hidden="true" />
      </li>
    </ul>
  </div>
</template>
