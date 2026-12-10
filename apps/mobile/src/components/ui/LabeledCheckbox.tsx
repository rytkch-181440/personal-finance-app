import { Text, View } from 'nitro-ui-renderer'
import { Pressable, type PressableProps } from './Pressable'

export type LabeledCheckboxProps = PressableProps & { label: string; checked?: boolean }

export function LabeledCheckbox({ label, checked = false, layout, ...props }: LabeledCheckboxProps) {
  return (
    <Pressable {...props} layout={{ flexDirection: 'row', alignItems: 'center', gap: 8, ...layout }}>
      <View
        layout={{ width: 20, height: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
        style={{ background: checked ? '#2563eb' : '#ffffff', cornerRadius: 6, borderColor: '#d1d5db' }}
      >
        {checked ? <Text color="#ffffff" fontSize={14}>✓</Text> : null}
      </View>
      <Text>{label}</Text>
    </Pressable>
  )
}
