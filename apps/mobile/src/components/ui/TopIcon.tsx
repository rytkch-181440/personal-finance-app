import { Text, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import { colors } from '../../theme'

export function TopIcon({ children, label }: { children?: ReactNode; label?: string }) {
  return (
    <View layout={{ alignItems: 'center', gap: 4 }}>
      {children}
      {label ? <Text fontSize={11} color={colors.ink500}>{label}</Text> : null}
    </View>
  )
}
