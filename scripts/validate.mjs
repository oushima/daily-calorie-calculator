import { globSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'
import checker from 'vnu-jar'
import { withPreview } from './preview.mjs'

const dir = mkdtempSync(join(tmpdir(), 'daily-calories-'))
const files = ['index.html', ...globSync(['docs/**/*.{html,svg,css}', 'design/**/*.svg'])]
async function capture(url) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.goto(url)
    await page.waitForSelector('output')
    for (const id of ['language', 'activity', 'formula']) {
      await page.click('#' + id)
      const file = join(dir, id + '-open.html')
      writeFileSync(file, await page.content())
      files.push(file)
      await page.keyboard.press('Escape')
    }
    await page.locator('.units label').first().click()
    for (const locale of ['en-US', 'ja', 'nl']) {
      await page.click('#language')
      await page.click('#language-option-' + locale)
      for (const state of ['metric', 'us', 'invalid']) {
        if (state === 'us') await page.locator('.units label').last().click()
        if (state === 'invalid') await page.fill('#age', '')
        const file = join(dir, locale + '-' + state + '.html')
        writeFileSync(file, await page.content())
        files.push(file)
      }
      await page.click('.reset')
      await page.locator('.units label').first().click()
    }
    await page.click('.compare')
    const file = join(dir, 'compare.html')
    writeFileSync(file, await page.content())
    files.push(file)
  } finally {
    await browser.close()
  }
}
try {
  await withPreview(capture)
  const output = await checker.vnu.check([
    '--Werror',
    '--also-check-css',
    '--also-check-svg',
    ...files,
  ])
  if (output) process.stdout.write(output)
  console.log(
    'Nu Html Checker passed for ' + files.length + ' source, built and rendered documents.',
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
