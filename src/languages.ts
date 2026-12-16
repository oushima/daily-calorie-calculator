export const languages = {
  'en-US': 'English (US)',
  ja: '日本語',
  nl: 'Nederlands',
} as const
export type Language = keyof typeof languages
export type Preference = Language | 'auto'

export function detectLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    switch (tag.toLowerCase().split('-')[0]) {
      case 'ja':
        return 'ja'
      case 'nl':
        return 'nl'
      case 'en':
        return 'en-US'
    }
  }
  return 'en-US'
}

export function readPreference(): Preference {
  try {
    const value = localStorage.getItem('daily-calories.language')
    if (value === 'en-US' || value === 'nl' || value === 'ja') return value
  } catch {
    // Storage can be disabled. The browser language still works.
  }
  return 'auto'
}

export function savePreference(value: Preference) {
  try {
    if (value === 'auto') localStorage.removeItem('daily-calories.language')
    else localStorage.setItem('daily-calories.language', value)
  } catch {
    // The selection remains active in this tab.
  }
}
