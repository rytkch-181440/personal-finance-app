import { Image, View } from 'nitro-ui-renderer'
import type { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { iconFor } from './category-icon'

export function CatIcon({
  name,
  kMap,
  size = 18,
}: {
  name: string
  kMap: Record<string, string>
  size?: number
}) {
  const icon: ImageLoader = iconFor(name, kMap)
  return (
    <View layout={{ width: size, height: size }}>
      <Image image={icon} style={{ tintColor: '#374151' }} layout={{ width: size, height: size }} />
    </View>
  )
}
