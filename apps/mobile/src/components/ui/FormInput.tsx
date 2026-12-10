import { Text, TextInput, View } from 'nitro-ui-renderer'
import type { TextInputProps } from 'nitro-ui-renderer'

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
        style={{ background: '#ffffff', cornerRadius: 10, borderColor: error ? '#dc2626' : '#d1d5db' }}
      />
      {error ? <Text color="#dc2626" fontSize={12}>{error}</Text> : null}
    </View>
  )
}
