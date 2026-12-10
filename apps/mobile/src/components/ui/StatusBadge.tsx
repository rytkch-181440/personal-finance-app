import { Text, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import { colors } from '../../theme'

export type StatusBadgeProps = { label: string; tone?: 'neutral' | 'success' | 'danger' | 'warning'; children?: ReactNode }

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const tones: Record<string, [string, string]> = {
    neutral: [colors.paper100, colors.ink700],
    success: [colors.green100, colors.green600],
    danger: [colors.red100, colors.red600],
    warning: [colors.amber100, colors.ink700],
  }
  const [bg, fg] = tones[tone] ?? tones.neutral
  return (
    <View layout={{ paddingHorizontal: 10, paddingVertical: 4 }} style={{ background: bg, cornerRadius: 999 }}>
      <Text color={fg} fontSize={12} fontWeight="semibold">{label}</Text>
    </View>
  )
}
