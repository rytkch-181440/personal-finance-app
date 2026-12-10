import { Text, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'

export function TopIcon({ children, label }: { children?: ReactNode; label?: string }) {
  return (
    <View layout={{ alignItems: 'center', gap: 4 }}>
      {children}
      {label ? <Text fontSize={11} color="#6b7280">{label}</Text> : null}
    </View>
  )
}
