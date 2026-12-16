export type Units = 'metric' | 'us'

// KEEP: use only an explicit region. Maximizing a bare "en" would guess US units.
// Covered by the browser measurement preferences test.
export function detectUnits(tag: string): Units {
  try {
    const locale = new Intl.Locale(tag)
    const extensions = locale
      .toString()
      .split('-u-')[1]
      ?.split(/-[a-z0-9]-/)[0]
    const system = extensions?.match(/(?:^|-)ms-(metric|uksystem|ussystem)(?:-|$)/)?.[1]
    if (system) return system === 'ussystem' ? 'us' : 'metric'
    const override = extensions?.match(/(?:^|-)rg-([a-z]{2}|[0-9]{3})zzzz(?:-|$)/)?.[1]
    return (override?.toUpperCase() ?? locale.region) === 'US' ? 'us' : 'metric'
  } catch {
    return 'metric'
  }
}

const cmPerInch = 2.54
const kgPerPound = 0.45359237

export function parseNumber(value: string) {
  const clean = value.normalize('NFKC').trim().replace(',', '.')
  return /^\d+(?:\.\d+)?$/.test(clean) ? Number(clean) : NaN
}

export function inRange(value: number, min: number, max: number) {
  return value >= min && value <= max
}

function display(value: number) {
  return Number.isFinite(value) ? String(Math.round(value * 100) / 100) : ''
}

export function toUS(height: number, weight: number) {
  const total = Math.round((height / cmPerInch) * 100) / 100
  return {
    feet: display(Math.floor(total / 12)),
    inches: display(total % 12),
    pounds: display(weight / kgPerPound),
  }
}

export function fromUS(feet: string, inches: string, pounds: string) {
  const ft = parseNumber(feet)
  const inch = parseNumber(inches)
  const height = Number.isInteger(ft) && inch < 12 ? (ft * 12 + inch) * cmPerInch : NaN
  return { height, weight: parseNumber(pounds) * kgPerPound }
}

export function example() {
  const height = 175
  const weight = 70
  return {
    height,
    weight,
    cm: String(height),
    kg: String(weight),
    age: '30',
    ...toUS(height, weight),
  }
}

export type Measurements = ReturnType<typeof example>
export type Field = Exclude<keyof Measurements, 'weight' | 'height'>

// KEEP: convert only the dimension being edited. Reinterpreting rounded labels on a
// unit switch changes the result after a round trip (see the unit-switch test).
export function edit(state: Measurements, field: Field, text: string) {
  state[field] = text
  if (field === 'age') return
  if (field === 'cm' || field === 'kg') {
    if (field === 'cm') {
      state.height = parseNumber(text)
      const { feet, inches } = toUS(state.height, state.weight)
      state.feet = feet
      state.inches = inches
    } else {
      state.weight = parseNumber(text)
      state.pounds = toUS(state.height, state.weight).pounds
    }
    return
  }
  const { height, weight } = fromUS(state.feet, state.inches, state.pounds)
  if (field === 'pounds') {
    state.weight = weight
    state.kg = display(weight)
  } else {
    state.height = height
    state.cm = display(height)
  }
}
