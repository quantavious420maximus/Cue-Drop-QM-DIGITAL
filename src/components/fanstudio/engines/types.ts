import type { Mime, StudioTemplate } from '../../../domain/fanstudio/types'

export interface RenderedFile {
  blob: Blob
  seconds: number
  mime: Mime
}

export interface EngineProps {
  template: StudioTemplate
  quotaLeft: number
  /** Asked before each render (it counts one against the daily limit); false stops the render. */
  onStart: () => Promise<boolean>
  onRendered: (file: RenderedFile) => void
  /** Told when a render starts and ends, so the monitor can show that it is recording. */
  onBusy?: (busy: boolean) => void
}
