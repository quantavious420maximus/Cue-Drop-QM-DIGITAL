import type { Result } from '../types'

/** The outcome of a domain function is Scena's own `Result`: a value, or one or more errors with a stable code the interface translates. */
export type { Result }

export const ok = <T>(value: T): Result<T> => ({ ok: true, value })
export const fail = (code: string, message: string): Result<never> => ({ ok: false, errors: [{ code, message }] })
export const failAll = (errors: { code: string; message: string }[]): Result<never> => ({ ok: false, errors })
