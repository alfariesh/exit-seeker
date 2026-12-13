import {
  type Address,
  address,
  appendTransactionMessageInstruction,
  blockhash,
  compileTransaction,
  createTransactionMessage,
  getBase58Encoder,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  type SignatureBytes,
  type Transaction,
} from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { decodeExitTransaction, encodeSignedTransaction, transactionIdOf } from './exit-transaction'

const SELLER: Address = address('FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo')
const MAKER: Address = address('6GeteZvhByTRwmK39rda8GXoPdtS3Qrq6phEhcqPrhGx')
const MEMO: Address = address('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr')

function unsignedTransaction(feePayer: Address = SELLER, otherSigner?: Address): Transaction {
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayer(feePayer, m),
    (m) =>
      setTransactionMessageLifetimeUsingBlockhash(
        { blockhash: blockhash('EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N'), lastValidBlockHeight: 100n },
        m,
      ),
    (m) =>
      appendTransactionMessageInstruction(
        {
          programAddress: MEMO,
          accounts: otherSigner ? [{ address: otherSigner, role: 2 }] : [],
          data: new Uint8Array([104, 105]),
        },
        m,
      ),
  )
  return compileTransaction(message)
}

function signedBy(transaction: Transaction, signer: Address, byte: number): Transaction {
  return {
    ...transaction,
    signatures: { ...transaction.signatures, [signer]: new Uint8Array(64).fill(byte) as SignatureBytes },
  }
}

describe('exit transaction', () => {
  it('decodes the base64 from a quote into the bytes it was built from, without changing the message', () => {
    const original = unsignedTransaction()
    const base64 = getBase64EncodedWireTransaction(original)
    const decoded = decodeExitTransaction(base64)
    expect(Array.from(decoded.messageBytes)).toEqual(Array.from(original.messageBytes))
    expect(decoded.signatures[SELLER]).toBeNull()
    expect(encodeSignedTransaction(decoded)).toBe(base64)
  })

  it('encodes what the wallet signed with the signature in the seller’s slot', () => {
    const signed = signedBy(decodeExitTransaction(getBase64EncodedWireTransaction(unsignedTransaction())), SELLER, 7)
    const again = decodeExitTransaction(encodeSignedTransaction(signed))
    expect(Array.from(again.signatures[SELLER] ?? [])).toEqual(new Array(64).fill(7))
  })

  it('names the transaction by its first signature, and not at all while that slot is empty', () => {
    const unsigned = unsignedTransaction()
    expect(transactionIdOf(unsigned)).toBeNull()
    const id = transactionIdOf(signedBy(unsigned, SELLER, 1))
    expect(Array.from(getBase58Encoder().encode(id ?? ''))).toEqual(new Array(64).fill(1))
    // Gasless: the market maker pays and signs first; the seller's signature alone does not name it.
    const gasless = unsignedTransaction(MAKER, SELLER)
    expect(transactionIdOf(signedBy(gasless, SELLER, 1))).toBeNull()
  })
})
