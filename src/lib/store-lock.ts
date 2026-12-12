import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * Whether the code running now is inside a store job (`withStore`), which holds the one place in line of its instance. A model call made there would
 * freeze every other request of the instance for as long as the model takes, so the model client refuses to run when this says yes.
 * It follows the async chain of the job and nothing else: another request that happens to run at the same time is not inside it.
 */
const als = new AsyncLocalStorage<{ held: true }>()

export const runHoldingStore = <T>(job: () => T): T => als.run({ held: true }, job)

export const isHoldingStore = (): boolean => als.getStore()?.held === true
