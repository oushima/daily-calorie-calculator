import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimate, formulas, factors, type Profile } from '../src/energy.ts'
import { detectUnits, edit, example, fromUS, parseNumber, toUS } from '../src/measurements.ts'
import { detectLanguage } from '../src/languages.ts'

const profile: Profile = { age: 30, weight: 70, height: 175, sex: 'male', activity: 'moderate' }

test('three published formulas, both coefficients for sex', () => {
  const results = (sex: Profile['sex']) =>
    formulas.map((formula) => {
      const { rest, daily } = estimate({ ...profile, sex }, formula)
      return [rest, daily]
    })
  assert.deepEqual(results('male'), [
    [1649, 2556],
    [1696, 2628],
    [1702, 2638],
  ])
  assert.deepEqual(results('female'), [
    [1483, 2298],
    [1507, 2336],
    [1508, 2337],
  ])
})

test('Harris–Benedict constants at rounding boundaries', () => {
  const sample = { ...profile, weight: 60 }
  assert.equal(estimate(sample, 'original').rest, 1564)
  assert.equal(estimate({ ...sample, sex: 'female' }, 'revised').rest, 1415)
})

test('rounding happens after multiplication and the parts add up', () => {
  assert.equal(estimate({ ...profile, height: 179 }, 'mifflin').daily, 2594)
  for (const activity of Object.keys(factors) as Profile['activity'][]) {
    for (const formula of formulas) {
      const { daily, extra, rest } = estimate({ ...profile, activity }, formula)
      assert.equal(rest + extra, daily)
      assert.ok(extra > 0)
    }
  }
})

test('activity changes daily energy without changing resting energy', () => {
  const totals = Object.keys(factors).map((key) => {
    const { rest, daily } = estimate(
      { ...profile, activity: key as Profile['activity'] },
      'mifflin',
    )
    assert.equal(rest, 1649)
    return daily
  })
  assert.deepEqual(totals, [1979, 2267, 2556, 2844, 3133])
})

test('unit-switch keeps the original dimension even when a different one changes', () => {
  const state = example()
  edit(state, 'kg', '70,125')
  edit(state, 'inches', '11.5')
  assert.equal(state.weight, 70.125)
  assert.equal(state.kg, '70,125')
  assert.equal(state.cm, '181.61')
  edit(state, 'pounds', '165')
  edit(state, 'cm', '177')
  assert.equal(state.pounds, '165')
  assert.equal(state.weight, 165 * 0.45359237)
  assert.deepEqual(toUS(182.88, 70), { feet: '6', inches: '0', pounds: '154.32' })
  assert.ok(Number.isNaN(fromUS('5', '12', '155').height))
  assert.ok(Number.isNaN(fromUS('5.5', '2', '155').height))
})

test('accept localized decimals and reject partial, negative or malformed input', () => {
  assert.equal(parseNumber(' ８７．５ '), 87.5)
  assert.equal(parseNumber('87,5'), 87.5)
  for (const invalid of ['', '  ', '-1', '1e2', '3.', '48kg', '7,8,2', '4.5.6']) {
    assert.ok(Number.isNaN(parseNumber(invalid)), invalid)
  }
})

test('automatic language follows the first supported browser preference', () => {
  assert.equal(detectLanguage(['fr-CA', 'nl-BE', 'en']), 'nl')
  assert.equal(detectLanguage(['ja-JP', 'nl']), 'ja')
  assert.equal(detectLanguage(['en-GB', 'nl']), 'en-US')
  assert.equal(detectLanguage(['fr']), 'en-US')
  assert.equal(detectLanguage([]), 'en-US')
})

test('browser measurement preferences take precedence, with metric for ambiguous locales', () => {
  for (const tag of ['en-US', 'es-US', 'en-CA-u-ms-ussystem', 'nl-NL-u-rg-uszzzz']) {
    assert.equal(detectUnits(tag), 'us', tag)
  }
  for (const tag of [
    'en',
    'en-GB',
    'nl-NL',
    'ja-JP',
    'en-US-u-ms-metric',
    'en-US-u-rg-gbzzzz',
    'en-US-u-ms-uksystem',
    'invalid_tag',
    '',
  ]) {
    assert.equal(detectUnits(tag), 'metric', tag)
  }
})
