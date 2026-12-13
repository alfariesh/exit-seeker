import Ionicons from '@expo/vector-icons/Ionicons'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ComponentProps } from 'react'
import { View } from 'react-native'

export type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name']
  title: string
  description: string
  action?: { label: string; onPress: () => void }
}

/** Nothing to show yet: what that means and the one thing to do next. */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const mutedColor = useThemeColor('muted')
  return (
    <View className="items-center gap-3 px-4 py-8">
      <Ionicons accessibilityElementsHidden importantForAccessibility="no" color={mutedColor} name={icon} size={40} />
      <Typography align="center" type="h5">
        {title}
      </Typography>
      <Typography align="center" color="muted" type="body-sm">
        {description}
      </Typography>
      {action ? (
        <Button className="mt-2 self-stretch" onPress={action.onPress} variant="secondary">
          {action.label}
        </Button>
      ) : null}
    </View>
  )
}
