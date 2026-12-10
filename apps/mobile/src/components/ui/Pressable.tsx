import { TapGestureRecognizer, View, type ViewProps } from 'nitro-ui-renderer'
import { useMemo, type ReactNode } from 'react'

export type PressableProps = Omit<ViewProps, 'gestureRecognizers' | 'children'> & {
  onPress?: () => void
  disabled?: boolean
  children?: ReactNode
}

export function Pressable({ onPress, disabled, children, ...props }: PressableProps) {
  const gestures = useMemo(() => {
    if (!onPress || disabled) return undefined
    const gesture = new TapGestureRecognizer()
    gesture.onTap = onPress
    return [gesture]
  }, [onPress, disabled])
  return (
    <View {...props} gestureRecognizers={gestures} isUserInteractionEnabled={gestures !== undefined}>
      {children}
    </View>
  )
}
