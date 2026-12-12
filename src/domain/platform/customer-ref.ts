import { createHash } from 'node:crypto'

/** An opaque stand-in for the buyer: a hash of the address with a fixed prefix, so the mirror and the hand-off never carry the address. 64 hexadecimal characters, the shape of a `customer_ref` of the contract. */
export const standInCustomerRef = (email: string): string => createHash('sha256').update(`scena-stand-in|${email.trim().toLowerCase()}`).digest('hex')
