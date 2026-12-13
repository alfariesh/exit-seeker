import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import { BottomSheet } from 'heroui-native/bottom-sheet'
import type { RefObject } from 'react'

import type { SampleWallet } from '@/lib/api/contract'
import { samplesCopy } from '../samples-copy'
import { SamplesUiList } from './samples-ui-list'

/** A bottom sheet listing the sample wallets; picking one closes it and hands the wallet to `onPick`. */
export function SamplesUiPickerSheet({
  sheetRef,
  onPick,
}: {
  sheetRef: RefObject<BottomSheetRef | null>
  onPick: (wallet: SampleWallet) => void
}) {
  return (
    <BottomSheet ref={sheetRef}>
      <BottomSheet.Content>
        <BottomSheet.Header className="mb-5 gap-2">
          <BottomSheet.Title>{samplesCopy.sheetTitle}</BottomSheet.Title>
          <BottomSheet.Description>{samplesCopy.sheetDescription}</BottomSheet.Description>
        </BottomSheet.Header>
        <SamplesUiList
          onPick={(wallet) => {
            sheetRef.current?.dismiss()
            onPick(wallet)
          }}
        />
      </BottomSheet.Content>
    </BottomSheet>
  )
}
