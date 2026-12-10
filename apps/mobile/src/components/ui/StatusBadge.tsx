import { Text, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'

export type StatusBadgeProps = { label: string; tone?: 'neutral' | 'success' | 'danger' | 'warning'; children?: ReactNode }

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const colors: Record<string, [string, string]> = {
    neutral: ['#f3f4f6', '#374151'],
    success: ['#dcfce7', '#166534'],
    danger: ['#fee2e2', '#991b1b'],
    warning: ['#fef3c7', '#92400e'],
  }
  const [bg, fg] = colors[tone] ?? colors.neutral
  return (
    <View layout={{ paddingHorizontal: 10, paddingVertical: 4 }} style={{ background: bg, cornerRadius: 999 }}>
      <Text color={fg} fontSize={12} fontWeight="semibold">{label}</Text>
    </View>
  )
}
