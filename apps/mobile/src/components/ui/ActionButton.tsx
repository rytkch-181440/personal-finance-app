import { Text } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import { Pressable, type PressableProps } from './Pressable'
import { colors } from '../../theme'

export type ActionButtonProps = PressableProps & {
  title?: string
  variant?: 'primary' | 'secondary' | 'danger'
  children?: ReactNode
}

export function ActionButton({ title, variant = 'primary', children, layout, style, ...props }: ActionButtonProps) {
  const background = variant === 'primary' ? colors.blue600 : variant === 'danger' ? colors.red600 : colors.ink100
  const color = variant === 'secondary' ? colors.ink900 : colors.paper0
  return (
    <Pressable
      {...props}
      layout={{ paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', ...layout }}
      style={{ background, cornerRadius: 10, ...style }}
    >
      {title ? <Text color={color} fontWeight="semibold">{title}</Text> : children}
    </Pressable>
  )
}
