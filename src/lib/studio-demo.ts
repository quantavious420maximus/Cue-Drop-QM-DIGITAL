import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ScanFile } from '../domain/studio/types'

/** The three test images drawn inside the project (abstract avatars, not photos of anybody). They never leave the server: only name, size and hash are kept. */
export const DEMO_SCAN_NAMES = ['scan-demo-1.svg', 'scan-demo-2.svg', 'scan-demo-3.svg'] as const

export async function demoScanFiles(): Promise<ScanFile[]> {
  return Promise.all(
    DEMO_SCAN_NAMES.map(async (name) => {
      const bytes = await readFile(join(process.cwd(), 'public', 'studio', name))
      return { name, size: bytes.byteLength, hash: createHash('sha256').update(bytes).digest('hex') }
    }),
  )
}
