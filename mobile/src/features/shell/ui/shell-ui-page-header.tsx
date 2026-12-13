import { Icon } from '@/components/icon/icon'
import type { IconName } from '@/components/icon/icon'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

export function ShellUiPageHeader({
  description = null,
  icon = null,
  title,
}: {
  description?: ReactNode | string
  icon?: ReactNode
  title: string
}) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-3">
        {icon}
        <Text className="flex-1 text-3xl font-semibold text-foreground">{title}</Text>
      </View>
      {typeof description === 'string' ? (
        <Text className="text-base font-normal leading-6 text-muted">{description}</Text>
      ) : (
        description
      )}
    </View>
  )
}

export function ShellUiHeaderTitle({
  foregroundColor,
  icon,
  tintColor,
  title,
}: {
  foregroundColor: string
  icon: IconName
  tintColor: string
  title: string
}) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
      <Icon color={tintColor} name={icon} size={22} />
      <Text className="text-xl font-semibold" style={{ color: foregroundColor }}>
        {title}
      </Text>
    </View>
  )
}
