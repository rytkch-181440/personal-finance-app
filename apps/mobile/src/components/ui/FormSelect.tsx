import { Text, View } from 'nitro-ui-renderer'
import { Pressable, type PressableProps } from './Pressable'

export type FormSelectProps = PressableProps & { label?: string; value?: string; placeholder?: string }

export function FormSelect({ label, value, placeholder = '選択してください', layout, ...props }: FormSelectProps) {
  return (
    <View layout={{ gap: 6, ...layout }}>
      {label ? <Text fontWeight="semibold">{label}</Text> : null}
      <Pressable
        {...props}
        layout={{ height: 44, paddingHorizontal: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        style={{ background: '#ffffff', cornerRadius: 10, borderColor: '#d1d5db' }}
      >
        <Text color={value ? '#111827' : '#9ca3af'}>{value ?? placeholder}</Text>
        <Text color="#9ca3af">▾</Text>
      </Pressable>
    </View>
  )
}
