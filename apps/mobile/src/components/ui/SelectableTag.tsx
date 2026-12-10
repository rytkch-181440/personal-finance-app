import { Text } from 'nitro-ui-renderer'
import { Pressable, type PressableProps } from './Pressable'

export type SelectableTagProps = PressableProps & { label: string; selected?: boolean }

export function SelectableTag({ label, selected = false, layout, style, ...props }: SelectableTagProps) {
  return (
    <Pressable
      {...props}
      layout={{ paddingVertical: 8, paddingHorizontal: 12, ...layout }}
      style={{ background: selected ? '#2563eb' : '#f3f4f6', cornerRadius: 999, ...style }}
    >
      <Text color={selected ? '#ffffff' : '#111827'} fontWeight={selected ? 'semibold' : 'regular'}>{label}</Text>
    </Pressable>
  )
}
