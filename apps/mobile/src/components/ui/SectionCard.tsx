import { View, type ViewProps } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'

export type SectionCardProps = ViewProps & { children?: ReactNode }

export function SectionCard({ children, layout, style, ...props }: SectionCardProps) {
  return (
    <View
      {...props}
      layout={{ padding: 16, gap: 12, ...layout }}
      style={{ background: '#ffffff', cornerRadius: 16, ...style }}
    >
      {children}
    </View>
  )
}
