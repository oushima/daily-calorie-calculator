import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import ts from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['docs/', 'records/', '.hallmark/']),
  js.configs.recommended,
  { files: ['tests/browser.mjs'], languageOptions: { globals: globals.browser } },
  { files: ['**/*.{mjs,js}'], languageOptions: { globals: globals.node } },
  { files: ['**/*.{ts,vue}'], extends: [ts.configs.strict] },
  ...vue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { parser: ts.parser, sourceType: 'module' },
    },
  },
  { files: ['src/**/*.{ts,vue}'], rules: { 'no-console': 'error', 'vue/no-v-html': 'error' } },
)
