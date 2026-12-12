/** The sound of one video element, routed once into one audio graph: a media element can be connected to a graph only once. */
export interface AudioTap {
  context: AudioContext
  tracks(): MediaStreamTrack[]
}

const taps = new WeakMap<HTMLVideoElement, AudioTap>()

export function audioTapFor(video: HTMLVideoElement, Context: typeof AudioContext = AudioContext): AudioTap {
  const known = taps.get(video)
  if (known) return known
  const context = new Context()
  const dest = context.createMediaStreamDestination()
  context.createMediaElementSource(video).connect(dest)
  const tap: AudioTap = { context, tracks: () => dest.stream.getAudioTracks() }
  taps.set(video, tap)
  return tap
}
