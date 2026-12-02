export const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const

export type Severity = (typeof SEVERITIES)[number]

export function severityOf(value: string | null | undefined): Severity | null {
  const key = value?.toLowerCase()
  if (key === 'moderate') return 'medium'
  return SEVERITIES.find((severity) => severity === key) ?? null
}
