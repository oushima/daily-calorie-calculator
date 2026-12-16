export type Sex = 'female' | 'male'
export const formulas = ['mifflin', 'revised', 'original'] as const
export type Formula = (typeof formulas)[number]

export const factors = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  vigorous: 1.725,
  intense: 1.9,
}
export type Activity = keyof typeof factors

export interface Profile {
  sex: Sex
  age: number
  height: number
  weight: number
  activity: Activity
}

// Coefficients use kilograms, centimeters and completed years.
function restingEnergy({ sex, age, height, weight }: Profile, formula: Formula) {
  const male = sex === 'male'
  switch (formula) {
    case 'mifflin':
      return 10 * weight + 6.25 * height - 5 * age + (male ? 5 : -161)
    case 'revised':
      return male
        ? 13.397 * weight + 4.799 * height - 5.677 * age + 88.362
        : 9.247 * weight + 3.098 * height - 4.33 * age + 447.593
    case 'original':
      return male
        ? 13.7516 * weight + 5.0033 * height - 6.755 * age + 66.473
        : 9.5634 * weight + 1.8496 * height - 4.6756 * age + 655.0955
  }
}

export function estimate(profile: Profile, formula: Formula) {
  const energy = restingEnergy(profile, formula)
  // KEEP: round only the final figures. At 1,673.75 × 1.55, early rounding adds a calorie.
  // The rounding test also checks that the two displayed parts sum to the daily total.
  const daily = Math.round(energy * factors[profile.activity])
  const rest = Math.round(energy)
  return { rest, extra: daily - rest, daily }
}
