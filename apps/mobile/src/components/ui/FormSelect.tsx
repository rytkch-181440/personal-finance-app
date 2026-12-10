import { Text, View } from 'nitro-ui-renderer'
import { Pressable, type PressableProps } from './Pressable'
import { colors } from '../../theme'

export type FormSelectProps = PressableProps & { label?: string; value?: string; placeholder?: string }

export function FormSelect({ label, value, placeholder = '選択してください', layout, ...props }: FormSelectProps) {
  return (
    <View layout={{ gap: 6, ...layout }}>
      {label ? <Text fontWeight="semibold">{label}</Text> : null}
      <Pressable
        {...props}
        layout={{ height: 44, paddingHorizontal: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        style={{ background: colors.paper0, cornerRadius: 10, borderColor: colors.ink300 }}
      >
        <Text color={value ? colors.ink900 : colors.ink300}>{value ?? placeholder}</Text>
        <Text color={colors.ink300}>▾</Text>
      </Pressable>
    </View>
  )
}
