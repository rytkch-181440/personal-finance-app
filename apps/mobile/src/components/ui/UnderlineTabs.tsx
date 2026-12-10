import { Text, View, type ViewProps } from 'nitro-ui-renderer'
import { Pressable } from './Pressable'
import { colors } from '../../theme'

export type UnderlineTab = { key: string; label: string }
export type UnderlineTabsProps = ViewProps & { tabs: UnderlineTab[]; value: string; onChange: (key: string) => void }

export function UnderlineTabs({ tabs, value, onChange, layout, ...props }: UnderlineTabsProps) {
  return (
    <View {...props} layout={{ flexDirection: 'row', gap: 16, paddingBottom: 8, ...layout }}>
      {tabs.map((tab) => {
        const active = tab.key === value
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            layout={{ paddingBottom: 8 }}
          >
            <Text color={active ? colors.blue600 : colors.ink500} fontWeight={active ? 'semibold' : 'regular'}>{tab.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
