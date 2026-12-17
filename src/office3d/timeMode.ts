export type OfficeTheme = 'day' | 'sunset' | 'evening'
export type TimeMode = OfficeTheme | 'auto'

export function resolveTimeMode(mode: TimeMode, hour = new Date().getHours()): OfficeTheme {
  if (mode !== 'auto') return mode
  if (hour >= 6 && hour < 16) return 'day'
  if (hour >= 16 && hour < 19) return 'sunset'
  return 'evening'
}
