import {
  getBase58Decoder,
  getBase64EncodedWireTransaction,
  getBase64Encoder,
  getTransactionDecoder,
  type Transaction,
} from '@solana/kit'

// The aggregator's transaction travels as base64 wire bytes (ARCHITECTURE.md §6). The app decodes it for the
// wallet and encodes what the wallet signed; it never edits the message.

/** The unsigned transaction from a quote, as the wallet adapter takes it. */
export function decodeExitTransaction(base64: string): Transaction {
  return getTransactionDecoder().decode(getBase64Encoder().encode(base64))
}

/** The signed transaction as base64 wire bytes, for `POST /v1/exits/submit`. */
export function encodeSignedTransaction(transaction: Transaction): string {
  return getBase64EncodedWireTransaction(transaction)
}

/**
 * The transaction id: the first signer's signature, once it is there. Null when someone else signs first and has
 * not yet (a gasless sale, where the market maker pays the fee) — then only the backend can name the id.
 */
export function transactionIdOf(transaction: Transaction): string | null {
  const first = Object.values(transaction.signatures)[0]
  return first ? getBase58Decoder().decode(first) : null
}
