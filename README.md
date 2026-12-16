# Daily calorie calculator

[**Open the calculator**](https://oushima.github.io/daily-calorie-calculator/) · [Wireframes](docs/wireframes.svg) · [Build and deployment](https://github.com/oushima/daily-calorie-calculator/actions/workflows/pages.yml)

How much energy do you use in a day? Change the example measurements to see how much you burn at rest and how activity changes the total.

[![A daily estimate split into resting and activity calories](docs/calculator.webp)](https://oushima.github.io/daily-calorie-calculator/)

**Compare formulas** shows Mifflin–St Jeor and both Harris–Benedict equations side by side. These are estimates for adults. All calculations run in your browser.

Choose metric or US units. The calculator follows your browser language and remembers a manual choice of English (US), 日本語 or Nederlands. Measurements disappear on reload.

## Run locally

Use Node.js 24 and Java 21. The site uses Vue, TypeScript, Tailwind CSS and Vite.

```sh
npm ci
npx playwright install --only-shell chromium webkit firefox
npm run dev
```

Use `npm run dev:lan` for another device. `npm run check` runs the linters, tests, production build and W3C Nu validator. A passing build on `main` publishes to GitHub Pages and runs the browser tests again on the live site.
