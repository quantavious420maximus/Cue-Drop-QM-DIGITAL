/**
 * A microphone for the test browser that makes no sound: `getUserMedia` answers with the stream of a quiet tone that goes into a stream destination only,
 * never to the speakers. The page's own recorder (MediaRecorder) then records it for real, so the recording, the level and the upload are the real code.
 * Added only to the context that plays the artist; no browser flag is needed and nothing is heard on the machine.
 */
export const FAKE_MIC_SCRIPT = `(() => {
  if (!navigator.mediaDevices) return
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext()
    const tone = ctx.createOscillator()
    const quiet = ctx.createGain()
    quiet.gain.value = 0.2
    const out = ctx.createMediaStreamDestination()
    tone.connect(quiet)
    quiet.connect(out)
    tone.start()
    try { await ctx.resume() } catch {}
    return out.stream
  }
})()`
