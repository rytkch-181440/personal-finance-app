import { Text } from 'nitro-ui-renderer'
import { Pressable, type PressableProps } from './Pressable'
import { colors } from '../../theme'

export type SelectableTagProps = PressableProps & { label: string; selected?: boolean }

export function SelectableTag({ label, selected = false, layout, style, ...props }: SelectableTagProps) {
  return (
    <Pressable
      {...props}
      layout={{ paddingVertical: 8, paddingHorizontal: 12, ...layout }}
      style={{ background: selected ? colors.blue600 : colors.paper100, cornerRadius: 999, ...style }}
    >
      <Text color={selected ? colors.paper0 : colors.ink900} fontWeight={selected ? 'semibold' : 'regular'}>{label}</Text>
    </Pressable>
  )
}
