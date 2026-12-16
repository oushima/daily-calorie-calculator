# Daily calorie calculator

[**Open the calculator**](https://oushima.github.io/daily-calorie-calculator/) · [Wireframes](design/wireframes.svg) · [Checks and deployment](https://github.com/oushima/daily-calorie-calculator/actions)

How much energy do you use in a day? Change the example measurements to see how much you burn at rest and how activity changes the total.

[![A daily estimate split into resting and activity calories](design/calculator.webp)](https://oushima.github.io/daily-calorie-calculator/)

**Compare formulas** shows Mifflin–St Jeor and both Harris–Benedict equations side by side. These are estimates for adults. All calculations run in your browser.

The calculator uses your browser’s language and units, with metric as the fallback. Switch between metric and US units or choose English (US), 日本語 or Nederlands. Only your language choice is saved.

## Run locally

Use Node.js 24 and Java 21. The site uses Vue, TypeScript, Tailwind CSS and Vite.

```sh
npm ci
npx playwright install --only-shell chromium webkit firefox
npm run dev
```

Use `npm run dev:lan` for another device. `npm run check` runs the linters, tests, production build and W3C Nu validator. Commit the generated `docs/` with the source. GitHub Pages publishes that folder from `main`.
