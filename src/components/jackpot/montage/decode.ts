import { DEMO_SAMPLE_RATE, synthDemoTrack } from '../../../domain/jackpot/demo-track'

/** A song as the browser holds it: one array of samples per channel. The file is decoded here and never leaves the page. */
export interface Track {
  channels: Float32Array[]
  sampleRate: number
  seconds: number
  source: 'demo' | 'upload'
  name: string
}

export function demoTrack(name: string): Track {
  const mono = synthDemoTrack({ sampleRate: DEMO_SAMPLE_RATE })
  return { channels: [mono, mono], sampleRate: DEMO_SAMPLE_RATE, seconds: mono.length / DEMO_SAMPLE_RATE, source: 'demo', name }
}

/** Decodes an audio file (resampled to 44.1 kHz, stereo at most). Throws when the browser cannot read the format. */
export async function decodeFile(file: File): Promise<Track> {
  const data = await file.arrayBuffer()
  const ctx = new OfflineAudioContext(2, 44100, 44100)
  const buf = await ctx.decodeAudioData(data)
  const channels = Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, i) => buf.getChannelData(i).slice())
  return { channels, sampleRate: buf.sampleRate, seconds: buf.duration, source: 'upload', name: file.name }
}
