import { Text } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import { Pressable, type PressableProps } from './Pressable'

export type ActionButtonProps = PressableProps & {
  title?: string
  variant?: 'primary' | 'secondary' | 'danger'
  children?: ReactNode
}

export function ActionButton({ title, variant = 'primary', children, layout, style, ...props }: ActionButtonProps) {
  const background = variant === 'primary' ? '#2563eb' : variant === 'danger' ? '#dc2626' : '#e5e7eb'
  const color = variant === 'secondary' ? '#111827' : '#ffffff'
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
