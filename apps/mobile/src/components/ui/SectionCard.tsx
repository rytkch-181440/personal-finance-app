import { View, type ViewProps } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import { colors } from '../../theme'

export type SectionCardProps = ViewProps & { children?: ReactNode }

export function SectionCard({ children, layout, style, ...props }: SectionCardProps) {
  return (
    <View
      {...props}
      layout={{ padding: 16, gap: 12, ...layout }}
      style={{ background: colors.paper0, cornerRadius: 16, ...style }}
    >
      {children}
    </View>
  )
}
