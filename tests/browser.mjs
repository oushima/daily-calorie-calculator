import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, firefox, webkit } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import { withPreview } from '../scripts/preview.mjs'

const screens = [
  { width: 375, height: 812, locale: 'ja-JP', lang: 'ja', title: '消費カロリー計算' },
  { width: 768, height: 1024, locale: 'nl-NL', lang: 'nl', title: 'Caloriebehoefte berekenen' },
  { width: 1440, height: 900, locale: 'en-US', lang: 'en-US', title: 'Daily calorie calculator' },
]

async function checkLayout(page) {
  const clipped = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'h1,h2,.sheet,header,footer,.control,table,dialog[open],.workspace,.intro,output,.units span,.frame,.quantity input',
      ),
    ]
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map((el) => [el.id || el.className, el.clientWidth, el.scrollWidth]),
  )
  assert.deepEqual(clipped, [])
}
async function checkAccessibility(page) {
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  )
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  assert.deepEqual(
    violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    [],
  )
}
async function exercise(browser, url, { width, height, locale, lang, title }) {
  const context = await browser.newContext({
    locale,
    viewport: { width, height },
    reducedMotion: width === 768 ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  const failures = []
  page.setDefaultTimeout(7500)
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) failures.push(message.text())
  })
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.status() + ' ' + response.url())
  })
  page.on('requestfailed', (request) =>
    failures.push(request.url() + ' ' + request.failure()?.errorText),
  )
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(url).origin) failures.push(request.url())
  })
  const total = async () =>
    Number((await page.locator('output strong').innerText()).replace(/\D/g, ''))
  const checkTitle = async () => {
    assert.equal(await page.locator('h1').innerText(), title)
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    assert.equal(await page.title(), title)
  }
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 })
    await checkTitle()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(
      await page.evaluate(() => [...document.images].every((img) => img.naturalWidth > 0)),
      true,
    )
    assert.equal(await page.locator('#language').inputValue(), 'auto')
    assert.equal(await total(), 2556)
    if (width === 768)
      assert.equal(
        await page.locator('output strong').evaluate((el) => getComputedStyle(el).animationName),
        'none',
      )
    if (browser.browserType() === chromium) {
      await checkAccessibility(page)
      if (process.env.CAPTURE) {
        await mkdir('records', { recursive: true })
        await page.screenshot({
          path: 'records/' + lang + '-' + width + '.png',
          fullPage: true,
          animations: 'disabled',
        })
      }
    }
    await checkLayout(page)
    const widths = await page
      .locator('.units label')
      .evaluateAll((labels) => labels.map((label) => label.clientWidth))
    assert.equal(widths[0], widths[1])
    await page.locator('.how').click()
    assert.equal(await page.locator('dialog[open] a').count(), 3)
    await page.keyboard.press('Escape')
    await page.locator('dialog').waitFor({ state: 'hidden' })
    if (width === 375 && browser.browserType() !== firefox) {
      await page.mouse.move(160, 450)
      await page.mouse.wheel(0, 160)
      await page.locator('header.away').waitFor({ state: 'attached' })
      await page.mouse.wheel(0, -160)
      await page.locator('header:not(.away)').waitFor({ state: 'attached' })
    }
    const arcs = page.locator('.energy-chart circle')
    assert.equal(await arcs.count(), 2)
    const length = () =>
      arcs
        .first()
        .getAttribute('stroke-dasharray')
        .then((value) => parseFloat(value))
    const initial = await length()
    assert.ok(Math.abs((initial + 14) / (100 * Math.PI) - 1649 / 2556) < 0.00001)
    await page.selectOption('#activity', 'sedentary')
    assert.ok((await length()) > initial)
    await page.selectOption('#activity', 'moderate')
    await page.locator('.sex').last().click()
    assert.equal(await total(), 2298)
    await page.fill('#kg', '７０，５')
    assert.equal(await total(), 2306)
    await page.fill('#age', '17')
    assert.equal(await page.locator('#age').getAttribute('aria-invalid'), 'true')
    assert.equal(await page.locator('output strong').innerText(), '—')
    assert.ok(await page.locator('.compare').isDisabled())
    assert.equal(await arcs.count(), 1)
    await page.fill('#age', '30')
    await page.locator('.units label').last().click()
    assert.equal(await total(), 2306)
    await checkLayout(page)
    await page.fill('#inches', '12')
    assert.ok(await page.locator('#error-height').isVisible())
    await page.fill('#inches', '7.5')
    await page.fill('#pounds', '135')
    await page.selectOption('#activity', 'light')
    await page.selectOption('#formula', 'original')
    const estimate = await total()
    assert.ok(estimate > 0 && estimate !== 2306)
    await page.locator('.units label').first().click()
    assert.equal(await total(), estimate)
    await page.locator('.reset').click()
    assert.equal(await total(), 2556)
    await page.locator('.compare').click()
    await page.locator('dialog[open] tbody').waitFor()
    assert.equal(await page.locator('tbody tr').count(), 3)
    await checkLayout(page)
    if (browser.browserType() === chromium) await checkAccessibility(page)
    await page.locator('tbody button').nth(1).click()
    assert.equal(await total(), 2628)
    await page.selectOption('#language', lang === 'ja' ? 'nl' : 'ja')
    const savedLang = await page.locator('html').getAttribute('lang')
    assert.notEqual(savedLang, lang)
    await page.reload()
    await page.locator('output').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), savedLang)
    assert.equal(await total(), 2556)
    const keys = await page.evaluate(() => Object.keys(localStorage))
    assert.deepEqual(keys, ['daily-calories.language'])
    await page.selectOption('#language', 'auto')
    await checkTitle()
    assert.deepEqual(failures, [])
    console.log(browser.browserType().name(), width, lang, 'passed')
  } finally {
    await context.close()
  }
}

async function run(url) {
  console.log('Checking', url)
  for (const engine of [chromium, webkit, firefox]) {
    const browser = await engine.launch()
    try {
      for (const screen of screens) await exercise(browser, url, screen)
    } finally {
      await browser.close()
    }
  }
}

if (process.env.TEST_URL) await run(process.env.TEST_URL)
else await withPreview(run)
