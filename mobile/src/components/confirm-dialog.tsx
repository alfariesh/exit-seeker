import { Button } from 'heroui-native/button'
import { Dialog } from 'heroui-native/dialog'
import { View } from 'react-native'

import { dialogCopy } from '@/lib/copy'

export type ConfirmDialogProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => void
  cancelLabel?: string
  /** `danger` for destructive or irreversible actions. */
  tone?: 'default' | 'danger'
  isConfirming?: boolean
}

/** Asks before a destructive or irreversible action (DESIGN.md §7: dialogs only for those). */
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  cancelLabel = dialogCopy.cancel,
  tone = 'default',
  isConfirming,
}: ConfirmDialogProps) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="gap-2">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <View className="mt-4 gap-3">
            <Button isDisabled={isConfirming} onPress={onConfirm} variant={tone === 'danger' ? 'danger' : 'primary'}>
              {confirmLabel}
            </Button>
            <Button isDisabled={isConfirming} onPress={() => onOpenChange(false)} variant="secondary">
              {cancelLabel}
            </Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
