import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import * as Clipboard from 'expo-clipboard'
import { BottomSheet } from 'heroui-native/bottom-sheet'
import { Button } from 'heroui-native/button'
import { FieldError } from 'heroui-native/field-error'
import { Input } from 'heroui-native/input'
import { Label } from 'heroui-native/label'
import { Spinner } from 'heroui-native/spinner'
import { TextField } from 'heroui-native/text-field'
import type { RefObject } from 'react'
import { useState } from 'react'

import { setViewMode } from '@/lib/view-mode'
import { authCopy } from '../auth-copy'
import { useResolveSkrName } from '../data-access/use-resolve-skr-name'
import { nameLookupProblem, parseWatchInput } from '../util/watch-input'

/** Asks for any wallet address, or a `.skr` name, and opens it read only ("watch" mode). */
export function AuthUiWatchSheet({ sheetRef }: { sheetRef: RefObject<BottomSheetRef | null> }) {
  const [text, setText] = useState('')
  const [wasSubmitted, setWasSubmitted] = useState(false)
  const resolveName = useResolveSkrName()
  const input = parseWatchInput(text)
  const lookupError =
    resolveName.isError && input.kind === 'name' && resolveName.variables === input.name
      ? authCopy.watchNameProblem[nameLookupProblem(resolveName.error)](input.name)
      : null
  const error = wasSubmitted && input.kind === 'invalid' ? authCopy.watchInvalid : lookupError
  const isLooking = resolveName.isPending

  function edit(next: string) {
    setText(next)
    resolveName.reset()
  }

  async function paste() {
    const pasted = (await Clipboard.getStringAsync()).trim()
    if (!pasted) return
    edit(pasted)
    // Show at once whether the pasted text is usable, instead of waiting for the button.
    setWasSubmitted(true)
  }

  function submit() {
    setWasSubmitted(true)
    if (isLooking) return
    if (input.kind === 'address') {
      sheetRef.current?.dismiss()
      setViewMode({ kind: 'watch', address: input.address })
    } else if (input.kind === 'name') {
      resolveName.mutate(input.name, {
        onSuccess: (found) => {
          sheetRef.current?.dismiss()
          setViewMode({ kind: 'watch', address: found.address, name: found.name })
        },
      })
    }
  }

  return (
    <BottomSheet ref={sheetRef}>
      <BottomSheet.Content>
        <BottomSheet.Header className="mb-5 gap-2">
          <BottomSheet.Title>{authCopy.watchTitle}</BottomSheet.Title>
          <BottomSheet.Description>{authCopy.watchDescription}</BottomSheet.Description>
        </BottomSheet.Header>
        <TextField isInvalid={error !== null}>
          <Label>{authCopy.watchLabel}</Label>
          <Input
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={edit}
            onSubmitEditing={submit}
            placeholder={authCopy.watchPlaceholder}
            returnKeyType="go"
            value={text}
          />
          <FieldError>{error ?? ''}</FieldError>
        </TextField>
        <Button className="mt-3 self-start" onPress={paste} size="sm" variant="secondary">
          {authCopy.watchPaste}
        </Button>
        <BottomSheet.Footer className="mt-5">
          <Button isDisabled={isLooking} onPress={submit}>
            {isLooking ? <Spinner color="default" size="sm" /> : null}
            <Button.Label>{isLooking ? authCopy.watchLooking : authCopy.watchConfirm}</Button.Label>
          </Button>
        </BottomSheet.Footer>
      </BottomSheet.Content>
    </BottomSheet>
  )
}
