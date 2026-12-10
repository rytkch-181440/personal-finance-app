import { Text, TextInput, View } from 'nitro-ui-renderer'
import type { TextInputProps } from 'nitro-ui-renderer'
import { colors } from '../../theme'

export type FormInputProps = Omit<TextInputProps, 'style'> & { label?: string; error?: string }

export function FormInput({ label, error, placeholder, defaultValue, layout, ...props }: FormInputProps) {
  return (
    <View layout={{ gap: 6, ...layout }}>
      {label ? <Text fontWeight="semibold">{label}</Text> : null}
      <TextInput
        {...props}
        placeholder={placeholder}
        defaultValue={defaultValue}
        layout={{ height: 44, paddingHorizontal: 12, borderWidth: 1 }}
        style={{ background: colors.paper0, cornerRadius: 10, borderColor: error ? colors.red600 : colors.ink300 }}
      />
      {error ? <Text color={colors.red600} fontSize={12}>{error}</Text> : null}
    </View>
  )
}
