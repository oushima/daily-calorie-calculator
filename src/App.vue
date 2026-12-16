<script setup lang="ts">
import { computed, ref, watch, watchEffect, onUnmounted, useTemplateRef } from 'vue'
import {
  Activity as Pulse,
  CircleHelp,
  Calculator,
  ChartColumn,
  Check,
  ChevronRight,
  Flame,
  Globe,
  LockKeyhole,
  Mars,
  RotateCcw,
  Venus,
  X,
} from '@lucide/vue'
import { useHeader } from './useHeader'
import { copy } from './copy'
import {
  languages,
  detectLanguage,
  readPreference,
  savePreference,
  type Language,
} from './languages'
import { estimate, factors, formulas, type Activity, type Formula, type Sex } from './energy'
import ChoiceMenu from './ChoiceMenu.vue'
import {
  detectUnits,
  edit,
  example,
  inRange,
  parseNumber,
  type Field,
  type Units,
} from './measurements'
import NumberField from './NumberField.vue'

const hidden = useHeader()
const preference = ref(readPreference())
const browserUnits = ref(detectUnits(navigator.language))
const manualUnits = ref<Units>()
const units = computed({
  get: () => manualUnits.value ?? browserUnits.value,
  set: (value: Units) => {
    manualUnits.value = value
  },
})
const browserLanguage = ref(detectLanguage(navigator.languages))
function languageChanged() {
  browserUnits.value = detectUnits(navigator.language)
  browserLanguage.value = detectLanguage(navigator.languages)
}
window.addEventListener('languagechange', languageChanged)
onUnmounted(() => window.removeEventListener('languagechange', languageChanged))
watch(preference, savePreference)
const language = computed(() =>
  preference.value === 'auto' ? browserLanguage.value : preference.value,
)
const t = computed(() => copy[language.value])
const format = computed(() => new Intl.NumberFormat(language.value).format)
watchEffect(() => {
  document.documentElement.lang = language.value
  document.title = t.value.title
})

const languageOptions = computed(() => [
  { value: 'auto' as const, label: t.value.auto },
  ...(Object.keys(languages) as Language[]).map((value) => ({
    value,
    label: languages[value],
    lang: value,
  })),
])
const activityOptions = computed(() =>
  (Object.keys(factors) as Activity[]).map((value) => {
    const [label, description] = t.value.levels[value]
    return { value, label, description }
  }),
)
const formulaOptions = computed(() =>
  formulas.map((value) => ({ value, label: t.value.names[value] })),
)

const metric = computed(() => units.value === 'metric')
const sex = ref<Sex>('male')
const activity = ref<Activity>('moderate')
const formula = ref<Formula>('mifflin')
const values = ref(example())
function update(field: Field, value: string) {
  edit(values.value, field, value)
}
function reset() {
  values.value = example()
  sex.value = 'male'
  activity.value = 'moderate'
  formula.value = 'mifflin'
}

const age = computed(() => parseNumber(values.value.age))
const errors = computed(() => {
  const { height, weight } = values.value
  const labels = t.value
  return {
    age: Number.isInteger(age.value) && inRange(age.value, 18, 110) ? '' : labels.invalidAge,
    height: inRange(height, 100, 250)
      ? ''
      : metric.value
        ? labels.invalidHeight
        : labels.invalidFeet,
    weight: inRange(weight, 20, 450)
      ? ''
      : metric.value
        ? labels.invalidWeight
        : labels.invalidPounds,
  }
})
const profile = computed(() =>
  Object.values(errors.value).some(Boolean)
    ? null
    : {
        sex: sex.value,
        activity: activity.value,
        age: age.value,
        height: values.value.height,
        weight: values.value.weight,
      },
)
const result = computed(() => profile.value && estimate(profile.value, formula.value))
const comparison = computed(() => {
  const current = profile.value
  return current ? formulas.map((id) => ({ id, ...estimate(current, id) })) : []
})
const dialog = useTemplateRef('dialog')
const mode = ref<'method' | 'compare'>('method')
function openDialog(tab: typeof mode.value) {
  hidden.value = false
  mode.value = tab
  dialog.value?.showModal()
}
function choose(id: Formula) {
  formula.value = id
  dialog.value?.close()
}
const heart = import.meta.env.BASE_URL + 'heart.svg'
const circumference = 100 * Math.PI
// Each round cap adds half the 10-unit stroke. Leave four more units for a visible gap.
const gap = 14
const arcs = computed(() => {
  const calories = result.value
  return calories
    ? [calories.rest, calories.extra].map(
        (part) => (circumference * part) / calories.daily - gap + ' ' + circumference,
      )
    : []
})
</script>

<template>
  <header :class="{ away: hidden }">
    <div class="frame flex items-center justify-between">
      <h1 class="flex items-center">
        <img :src="heart" alt="" width="48" height="48" />{{ t.title }}
      </h1>
      <div class="tools flex items-center">
        <button
          class="how inline-flex items-center gap-2"
          :aria-label="t.how"
          @click="openDialog('method')"
        >
          <CircleHelp :size="20" aria-hidden="true" /><span>{{ t.how }}</span>
        </button>
        <ChoiceMenu
          id="language"
          v-model="preference"
          :label="t.language"
          :options="languageOptions"
          compact
        >
          <Globe :size="18" aria-hidden="true" />
        </ChoiceMenu>
      </div>
    </div>
  </header>
  <main class="frame">
    <div class="intro flex justify-between gap-4">
      <p>{{ t.intro }}</p>
      <button class="reset inline-flex items-center gap-2" @click="reset">
        <RotateCcw :size="16" aria-hidden="true" />{{ t.reset }}
      </button>
    </div>

    <div class="workspace grid">
      <form class="sheet details grid" aria-labelledby="details" novalidate @submit.prevent>
        <div class="flex items-center justify-between gap-2">
          <h2 id="details">{{ t.details }}</h2>
          <fieldset class="units grid relative">
            <legend class="sr-only">{{ t.units }}</legend>
            <label v-for="unit in ['metric', 'us'] as const" :key="unit">
              <input v-model="units" type="radio" name="units" :value="unit" class="sr-only" />
              <span>{{ t[unit] }}</span>
            </label>
          </fieldset>
        </div>
        <fieldset>
          <legend class="field-name">{{ t.sex }}</legend>
          <div class="grid grid-cols-2 gap-3">
            <label v-for="option in ['male', 'female'] as const" :key="option" class="sex">
              <input v-model="sex" class="sr-only" type="radio" name="sex" :value="option" />
              <span class="control flex items-center justify-center gap-2">
                <component :is="option === 'male' ? Mars : Venus" :size="20" aria-hidden="true" />{{
                  t[option]
                }}
              </span>
            </label>
          </div>
        </fieldset>
        <div>
          <div class="measurements grid gap-3" :class="{ imperial: !metric }">
            <NumberField
              field="age"
              :value="values.age"
              :label="t.age"
              :unit="t.years"
              :error="errors.age ? 'error-age' : undefined"
              @edit="update"
            />
            <NumberField
              v-if="metric"
              field="cm"
              :value="values.cm"
              :label="t.height"
              unit="cm"
              :error="errors.height ? 'error-height' : undefined"
              @edit="update"
            />
            <fieldset v-else class="us-height">
              <legend class="field-name">{{ t.height }}</legend>
              <div class="grid grid-cols-2 gap-2">
                <NumberField
                  field="feet"
                  compact
                  :value="values.feet"
                  :label="t.feet"
                  unit="ft"
                  :error="errors.height ? 'error-height' : undefined"
                  @edit="update"
                />
                <NumberField
                  field="inches"
                  compact
                  :value="values.inches"
                  :label="t.inches"
                  unit="in"
                  :error="errors.height ? 'error-height' : undefined"
                  @edit="update"
                />
              </div>
            </fieldset>
            <NumberField
              :field="metric ? 'kg' : 'pounds'"
              :value="metric ? values.kg : values.pounds"
              :label="t.weight"
              :unit="metric ? 'kg' : 'lb'"
              :error="errors.weight ? 'error-weight' : undefined"
              @edit="update"
            />
          </div>
          <div aria-live="polite">
            <template v-for="(message, field) in errors" :key="field">
              <p v-if="message" :id="'error-' + field" class="error">{{ message }}</p>
            </template>
          </div>
        </div>
        <div>
          <span class="field-name">{{ t.activity }}</span>
          <ChoiceMenu
            id="activity"
            v-model="activity"
            :label="t.activity"
            :options="activityOptions"
            described-by="description"
          >
            <Pulse :size="20" aria-hidden="true" />
          </ChoiceMenu>
          <span id="description" class="hint block">{{ t.levels[activity][1] }}</span>
        </div>
        <div>
          <span class="field-name">{{ t.formula }}</span>
          <ChoiceMenu id="formula" v-model="formula" :label="t.formula" :options="formulaOptions">
            <Calculator :size="20" aria-hidden="true" />
          </ChoiceMenu>
        </div>
      </form>

      <section class="sheet result flex flex-col" aria-labelledby="result">
        <div class="summary flex flex-col items-center justify-center">
          <h2 id="result">{{ t.daily }}</h2>
          <div class="dial grid">
            <svg
              viewBox="0 0 112 112"
              aria-hidden="true"
              class="energy-chart"
              :class="{ empty: !result }"
            >
              <circle v-if="!result" cx="56" cy="56" r="50" />
              <circle
                v-for="(arc, i) in arcs"
                :key="i"
                cx="56"
                cy="56"
                r="50"
                :stroke-dasharray="arc"
                :stroke-dashoffset="-gap / 2"
              />
            </svg>
            <output class="flex flex-col items-center justify-center" aria-atomic="true">
              <Flame :size="32" aria-hidden="true" />
              <strong :key="result?.daily">{{ result ? format(result.daily) : '—' }}</strong>
              <span>{{ t.perDay }}</span>
            </output>
          </div>
          <p>{{ result ? t.maintain : t.incomplete }}</p>
        </div>
        <dl class="breakdown grid grid-cols-2">
          <div v-for="part in ['rest', 'extra'] as const" :key="part">
            <dt class="flex items-center justify-center gap-2">
              <span class="swatch" aria-hidden="true"></span>{{ t[part] }}
            </dt>
            <dd>
              <strong>{{ result ? format(result[part]) : '—' }}</strong> kcal
            </dd>
          </div>
        </dl>
        <button
          class="compare flex justify-center items-center gap-2"
          :disabled="!result"
          @click="openDialog('compare')"
        >
          <ChartColumn :size="20" aria-hidden="true" />{{ t.compare
          }}<ChevronRight :size="16" aria-hidden="true" />
        </button>
      </section>
    </div>
  </main>
  <footer class="frame flex justify-between items-center gap-2">
    <span class="flex items-center gap-2"
      ><LockKeyhole :size="16" aria-hidden="true" />{{ t.privacy }}</span
    >
    <span>{{ t.caution }}</span>
  </footer>

  <dialog ref="dialog" aria-labelledby="dialog-title" @click.self="dialog?.close()">
    <div class="dialog-body">
      <div class="flex items-center justify-between gap-3">
        <h2 id="dialog-title">{{ mode === 'method' ? t.how : t.compare }}</h2>
        <button class="close grid" :aria-label="t.close" @click="dialog?.close()">
          <X :size="24" aria-hidden="true" />
        </button>
      </div>
      <template v-if="mode === 'method'">
        <p>{{ t.method }}</p>
        <p>{{ t.difference }}</p>
        <p>{{ t.limits }}</p>
        <h3>{{ t.sources }}</h3>
        <ul class="flex flex-wrap gap-x-4">
          <li>
            <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer"
              >Mifflin–St Jeor</a
            >
          </li>
          <li>
            <a
              href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11596422/#T2"
              target="_blank"
              rel="noreferrer"
              >Harris–Benedict</a
            >
          </li>
          <li>
            <a
              href="https://www.hhs.texas.gov/sites/default/files/documents/common-comparative-standards-for-rds-ltc-settings.pdf"
              target="_blank"
              rel="noreferrer"
              >{{ t.multipliers }}</a
            >
          </li>
        </ul>
      </template>
      <template v-else>
        <p>{{ t.comparison }}</p>
        <table>
          <thead>
            <tr>
              <th>{{ t.formula }}</th>
              <th>{{ t.rest }}</th>
              <th>{{ t.total }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in comparison" :key="row.id" :class="{ chosen: formula === row.id }">
              <th scope="row">
                <button :aria-pressed="formula === row.id" @click="choose(row.id)">
                  {{ t.names[row.id] }}
                  <Check v-if="formula === row.id" :size="16" aria-hidden="true" />
                </button>
              </th>
              <td>{{ format(row.rest) }}</td>
              <td>{{ format(row.daily) }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </div>
  </dialog>
</template>
