import { Text, View } from 'nitro-ui-renderer'
import { Pressable, type PressableProps } from './Pressable'
import { colors } from '../../theme'

export type LabeledCheckboxProps = PressableProps & { label: string; checked?: boolean }

export function LabeledCheckbox({ label, checked = false, layout, ...props }: LabeledCheckboxProps) {
  return (
    <Pressable {...props} layout={{ flexDirection: 'row', alignItems: 'center', gap: 8, ...layout }}>
      <View
        layout={{ width: 20, height: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
        style={{ background: checked ? colors.blue600 : colors.paper0, cornerRadius: 6, borderColor: colors.ink300 }}
      >
        {checked ? <Text color={colors.paper0} fontSize={14}>✓</Text> : null}
      </View>
      <Text>{label}</Text>
    </Pressable>
  )
}
