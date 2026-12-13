import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import * as Clipboard from 'expo-clipboard'
import { BottomSheet } from 'heroui-native/bottom-sheet'
import { Button } from 'heroui-native/button'
import { FieldError } from 'heroui-native/field-error'
import { Input } from 'heroui-native/input'
import { Label } from 'heroui-native/label'
import { TextField } from 'heroui-native/text-field'
import type { RefObject } from 'react'
import { useState } from 'react'

import { looksLikeSolanaAddress } from '@/lib/solana-address'
import { setViewMode } from '@/lib/view-mode'
import { authCopy } from '../auth-copy'

/** Asks for any wallet address and opens it read only ("watch" mode). */
export function AuthUiWatchSheet({ sheetRef }: { sheetRef: RefObject<BottomSheetRef | null> }) {
  const [address, setAddress] = useState('')
  const [wasSubmitted, setWasSubmitted] = useState(false)
  const isValid = looksLikeSolanaAddress(address)
  const showError = wasSubmitted && !isValid

  async function paste() {
    const text = (await Clipboard.getStringAsync()).trim()
    if (!text) return
    setAddress(text)
    // Show at once whether the pasted text is an address, instead of waiting for the button.
    setWasSubmitted(true)
  }

  function submit() {
    setWasSubmitted(true)
    if (!isValid) return
    sheetRef.current?.dismiss()
    setViewMode({ kind: 'watch', address: address.trim() })
  }

  return (
    <BottomSheet ref={sheetRef}>
      <BottomSheet.Content>
        <BottomSheet.Header className="mb-5 gap-2">
          <BottomSheet.Title>{authCopy.watchTitle}</BottomSheet.Title>
          <BottomSheet.Description>{authCopy.watchDescription}</BottomSheet.Description>
        </BottomSheet.Header>
        <TextField isInvalid={showError}>
          <Label>{authCopy.watchLabel}</Label>
          <Input
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setAddress}
            onSubmitEditing={submit}
            placeholder={authCopy.watchPlaceholder}
            returnKeyType="go"
            value={address}
          />
          <FieldError>{authCopy.watchInvalid}</FieldError>
        </TextField>
        <Button className="mt-3 self-start" onPress={paste} size="sm" variant="secondary">
          {authCopy.watchPaste}
        </Button>
        <BottomSheet.Footer className="mt-5">
          <Button onPress={submit}>{authCopy.watchConfirm}</Button>
        </BottomSheet.Footer>
      </BottomSheet.Content>
    </BottomSheet>
  )
}
