import { describe, expect, it } from 'vitest'
import { audioTapFor } from '../../src/components/fanstudio/engines/audio-tap'

describe('sunetul pe Safari (review)', () => {
  it('un video se leagă o singură dată de graficul audio, oricâte clipuri faci', () => {
    let sources = 0
    let contexts = 0
    class FakeContext {
      state = 'suspended'
      constructor() {
        contexts++
      }
      resume() {
        this.state = 'running'
        return Promise.resolve()
      }
      createMediaStreamDestination() {
        return { stream: { getAudioTracks: () => ['pista'] } }
      }
      createMediaElementSource() {
        sources++
        if (sources > 1) throw new Error('InvalidStateError')
        return { connect: () => {} }
      }
    }
    const video = {} as HTMLVideoElement
    const a = audioTapFor(video, FakeContext as unknown as typeof AudioContext)
    const b = audioTapFor(video, FakeContext as unknown as typeof AudioContext)
    expect(a).toBe(b)
    expect(sources).toBe(1)
    expect(contexts).toBe(1)
    expect(a.tracks()).toEqual(['pista'])
  })
})
