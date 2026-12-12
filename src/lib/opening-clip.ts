import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { speech } from '../domain/prezentare/lines'
import type { Engine } from '../domain/prezentare/opening'
import { heygenSetup, type HeygenEnv } from './heygen'
import { ttsFor, voiceIdFor } from './qm-server'

const env = process.env as HeygenEnv
const encoder = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg'].find(p => existsSync(p))
export function engines(): Engine[] {
  const available: Engine[] = []
  if (heygenSetup(env).connected) available.push('heygen')
  if (encoder && process.env.ELEVENLABS_API_KEY?.trim()) available.push('voice')
  if (encoder) available.push('rehearsal')
  return available
}

export async function renderPortrait(jpeg: Uint8Array, voice?: Uint8Array) {
  if (!encoder) throw Error('FFmpeg indisponibil')
  const dir = await mkdtemp(join(tmpdir(), 'orbit-show-'))
  try {
    await writeFile(join(dir, 'selfie.jpg'), jpeg, { mode: 0o600 })
    if (voice) await writeFile(join(dir, 'message.mp3'), voice, { mode: 0o600 })
    await promisify(execFile)(encoder, [
      '-nostdin', '-v', 'error', '-loop', '1', '-framerate', '24', '-i', 'selfie.jpg',
      ...(voice ? ['-i', 'message.mp3', '-c:a', 'aac', '-shortest', '-t', '45'] : ['-t', '18']),
      '-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,fade=in:d=0.35',
      '-c:v', 'libx264', '-threads', '3', '-tune', 'stillimage', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'message.mp4',
    ], { cwd: dir, timeout: 50000 })
    return await readFile(join(dir, 'message.mp4'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

/** A clip made on this computer (FFmpeg): the still portrait, with the voice when the engine is `voice`. The talking avatar is not made here: HeyGen hosts it. */
export async function localClip(engine: 'voice' | 'rehearsal', jpeg: Uint8Array, phase: (p: 'voice' | 'render') => Promise<void>) {
  if (engine === 'rehearsal') return renderPortrait(jpeg)
  await phase('voice')
  const voice = voiceIdFor(process.env, 'ro')
  const audio = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voice) + '/stream?output_format=mp3_44100_64', {
    method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: speech, ...ttsFor(process.env, 'ro'), language_code: 'ro' }),
    signal: AbortSignal.timeout(25000), cache: 'no-store',
  })
  if (!audio.ok) throw Error('ElevenLabs nu a returnat vocea.')
  const bytes = new Uint8Array(await audio.arrayBuffer())
  await phase('render')
  return renderPortrait(jpeg, bytes)
}
